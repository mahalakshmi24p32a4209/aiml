from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import text, or_
from typing import Optional, List, Dict, Any
from uuid import UUID
import re

from database import get_db
import models
import schemas
from app.core.security import verify_firebase_token

router = APIRouter(prefix="/search", tags=["search"])


def make_tsquery(q: str) -> str:
    """Generate a clean PostgreSQL tsquery string for prefix/partial matching."""
    # Clean query and find all alphanumeric words
    words = [w for w in re.findall(r"\w+", q) if w]
    if not words:
        return ""
    # Add prefix wildcard to each word for autocomplete search behavior
    return " & ".join(f"{word}:*" for word in words)


def get_sqlite_fallback(
    db: Session,
    q: Optional[str],
    type_filter: Optional[str],
    skip: int,
    limit: int,
    sort: str,
) -> Dict[str, Any]:
    """Fallback search logic for SQLite databases (e.g. testing or local development)."""
    # 1. Fetch from respective tables
    results = []

    q_clean = q.strip() if q else ""

    # Resource search
    if not type_filter or type_filter == "resources" or type_filter == "all":
        query = db.query(models.Resource)
        if q_clean:
            query = query.filter(
                or_(
                    models.Resource.title.ilike(f"%{q_clean}%"),
                    models.Resource.subject.ilike(f"%{q_clean}%"),
                    models.Resource.description.ilike(f"%{q_clean}%"),
                )
            )
        for r in query.all():
            results.append({
                "id": str(r.id),
                "type": "resource",
                "score": 1.0,
                "title": r.title,
                "created_at": r.created_at,
                "data": r,
            })

    # Announcement search
    if not type_filter or type_filter == "announcements" or type_filter == "all":
        query = db.query(models.Announcement)
        if q_clean:
            query = query.filter(
                or_(
                    models.Announcement.title.ilike(f"%{q_clean}%"),
                    models.Announcement.body.ilike(f"%{q_clean}%"),
                )
            )
        for a in query.all():
            results.append({
                "id": str(a.id),
                "type": "announcement",
                "score": 1.0,
                "title": a.title,
                "created_at": a.created_at,
                "data": a,
            })

    # Event search
    if not type_filter or type_filter == "events" or type_filter == "all":
        query = db.query(models.Event)
        if q_clean:
            query = query.filter(
                or_(
                    models.Event.title.ilike(f"%{q_clean}%"),
                    models.Event.description.ilike(f"%{q_clean}%"),
                    models.Event.venue.ilike(f"%{q_clean}%"),
                )
            )
        for e in query.all():
            results.append({
                "id": str(e.id),
                "type": "event",
                "score": 1.0,
                "title": e.title,
                "created_at": e.created_at,
                "data": e,
            })

    # Timetable search
    if not type_filter or type_filter == "timetables" or type_filter == "all":
        query = db.query(models.Timetable)
        if q_clean:
            query = query.filter(
                or_(
                    models.Timetable.subject.ilike(f"%{q_clean}%"),
                    models.Timetable.faculty_name.ilike(f"%{q_clean}%"),
                )
            )
        for t in query.all():
            results.append({
                "id": str(t.id),
                "type": "timetable",
                "score": 1.0,
                "title": t.subject,
                "created_at": t.created_at,
                "data": t,
            })

    # 2. Sort results
    if sort == "newest":
        results.sort(key=lambda x: x["created_at"], reverse=True)
    elif sort == "oldest":
        results.sort(key=lambda x: x["created_at"])
    else:  # relevance (no real scores in SQLite fallback, just sort by date)
        results.sort(key=lambda x: x["created_at"], reverse=True)

    # 3. Paginate
    total = len(results)
    paginated_results = results[skip : skip + limit]

    page = (skip // limit) + 1
    has_more = total > (skip + limit)

    return {
        "items": paginated_results,
        "total": total,
        "page": page,
        "limit": limit,
        "has_more": has_more,
    }


@router.get("", response_model=schemas.SearchListResponse)
def search_all(
    q: Optional[str] = Query(None, description="Search keyword"),
    type: Optional[str] = Query("all", description="Type filter: all, resources, announcements, events, timetables"),
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(10, ge=1, le=100, description="Items per page"),
    sort: str = Query("relevance", description="Sort by: relevance, newest, oldest"),
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(verify_firebase_token),
):
    """Universal Search API across resources, announcements, events, and timetables."""
    skip = (page - 1) * limit

    # Fallback to simple SQL search if SQLite is used
    if db.bind.dialect.name == "sqlite":
        return get_sqlite_fallback(db, q, type, skip, limit, sort)

    # Define tables based on filter
    tables = []
    if type == "resources":
        tables = ["resources"]
    elif type == "announcements":
        tables = ["announcements"]
    elif type == "events":
        tables = ["events"]
    elif type == "timetables":
        tables = ["timetables"]
    else:
        tables = ["resources", "announcements", "events", "timetables"]

    tsquery_str = make_tsquery(q) if q else ""

    sql_parts = []
    params = {}

    if q and tsquery_str:
        params["tsquery"] = tsquery_str
        for table in tables:
            title_col = "subject" if table == "timetables" else "title"
            sql_parts.append(f"""
                SELECT id::text, '{table[:-1]}' as type, 
                       ts_rank(search_vector, to_tsquery('english', :tsquery)) as score, 
                       {title_col} as title, created_at
                FROM {table}
                WHERE search_vector @@ to_tsquery('english', :tsquery)
            """)
    else:
        for table in tables:
            title_col = "subject" if table == "timetables" else "title"
            sql_parts.append(f"""
                SELECT id::text, '{table[:-1]}' as type, 
                       1.0 as score, 
                       {title_col} as title, created_at
                FROM {table}
            """)

    combined_sql = " UNION ALL ".join(sql_parts)

    # Apply sorting
    if sort == "newest":
        order_clause = "ORDER BY created_at DESC"
    elif sort == "oldest":
        order_clause = "ORDER BY created_at ASC"
    else:
        order_clause = "ORDER BY score DESC, created_at DESC"

    # Paginated IDs query
    final_sql = f"""
        WITH combined AS ({combined_sql})
        SELECT id, type, score, title, created_at FROM combined
        {order_clause}
        LIMIT :limit OFFSET :offset
    """
    
    # Count query
    count_sql = f"""
        WITH combined AS ({combined_sql})
        SELECT count(*) as total FROM combined
    """

    params["limit"] = limit
    params["offset"] = skip

    # Execute search queries
    try:
        db_items = db.execute(text(final_sql), params).all()
        total_count = db.execute(text(count_sql), {k: v for k, v in params.items() if k not in ["limit", "offset"]}).scalar() or 0
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database search failed: {str(e)}"
        )

    # Group IDs to fetch detailed rows
    resource_ids = [UUID(item.id) for item in db_items if item.type == "resource"]
    announcement_ids = [UUID(item.id) for item in db_items if item.type == "announcement"]
    event_ids = [UUID(item.id) for item in db_items if item.type == "event"]
    timetable_ids = [UUID(item.id) for item in db_items if item.type == "timetable"]

    # Fetch rows
    resources = {r.id: r for r in db.query(models.Resource).filter(models.Resource.id.in_(resource_ids)).all()} if resource_ids else {}
    announcements = {a.id: a for a in db.query(models.Announcement).filter(models.Announcement.id.in_(announcement_ids)).all()} if announcement_ids else {}
    events = {e.id: e for e in db.query(models.Event).filter(models.Event.id.in_(event_ids)).all()} if event_ids else {}
    timetables = {t.id: t for t in db.query(models.Timetable).filter(models.Timetable.id.in_(timetable_ids)).all()} if timetable_ids else {}

    # Assemble back in sorted order
    items = []
    for item in db_items:
        item_uuid = UUID(item.id)
        data = None

        if item.type == "resource" and item_uuid in resources:
            data = resources[item_uuid]
        elif item.type == "announcement" and item_uuid in announcements:
            data = announcements[item_uuid]
        elif item.type == "event" and item_uuid in events:
            data = events[item_uuid]
        elif item.type == "timetable" and item_uuid in timetables:
            data = timetables[item_uuid]

        if data:
            items.append({
                "id": str(item_uuid),
                "type": item.type,
                "score": float(item.score),
                "title": item.title,
                "data": data,
            })

    has_more = total_count > (skip + len(items))

    return {
        "items": items,
        "total": total_count,
        "page": page,
        "limit": limit,
        "has_more": has_more,
    }


@router.get("/suggestions", response_model=List[str])
def get_suggestions(
    q: str = Query("", description="Query keyword"),
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(verify_firebase_token),
):
    """Retrieve search query auto-complete suggestions while typing."""
    q_clean = q.strip()
    if not q_clean or len(q_clean) < 2:
        return []

    term = f"%{q_clean}%"
    suggestions = []

    # 1. Fetch matching Resource title and subjects
    res_titles = db.query(models.Resource.title).filter(models.Resource.title.ilike(term)).limit(5).all()
    res_subjects = db.query(models.Resource.subject).filter(models.Resource.subject.ilike(term)).limit(5).all()
    
    # 2. Fetch matching Announcement titles
    ann_titles = db.query(models.Announcement.title).filter(models.Announcement.title.ilike(term)).limit(5).all()
    
    # 3. Fetch matching Event titles
    evt_titles = db.query(models.Event.title).filter(models.Event.title.ilike(term)).limit(5).all()
    
    # 4. Fetch matching Timetable subjects
    tt_subjects = db.query(models.Timetable.subject).filter(models.Timetable.subject.ilike(term)).limit(5).all()

    # Flatten lists
    for r in res_titles: suggestions.append(r[0])
    for r in res_subjects: suggestions.append(r[0])
    for r in ann_titles: suggestions.append(r[0])
    for r in evt_titles: suggestions.append(r[0])
    for r in tt_subjects: suggestions.append(r[0])

    # De-duplicate case-insensitively and keep original casing
    seen = set()
    unique_suggestions = []
    for sug in suggestions:
        if sug and sug.strip():
            sug_clean = sug.strip()
            sug_lower = sug_clean.lower()
            if sug_lower not in seen:
                seen.add(sug_lower)
                unique_suggestions.append(sug_clean)

    return unique_suggestions[:8]
