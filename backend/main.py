from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os
from dotenv import load_dotenv
from database import engine, SessionLocal, Base
import models
from routers import resources, users, announcements, admin, search, classes, notifications
from datetime import datetime, timezone, timedelta

load_dotenv()

# Create tables on startup (gracefully handle DB connection failures)
try:
    Base.metadata.create_all(bind=engine)
    print("[DB] Schema tables created/verified successfully")
except Exception as e:
    print(f"[DB] Warning: Could not create tables on startup: {e}")
    print("[DB] Server will continue running - database may be unavailable")

app = FastAPI(
    title="AIML Connect - Resource Library API",
    description="Full-stack resource library API backend with Role-Based Access Control",
    version="1.0.0",
)

# CORS configuration
origins_str = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:3001")
origins = [origin.strip() for origin in origins_str.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(resources.router, prefix="/api")
app.include_router(users.router, prefix="/api")
app.include_router(announcements.router, prefix="/api")
app.include_router(admin.router, prefix="/api")
app.include_router(search.router, prefix="/api")
app.include_router(classes.router, prefix="/api")
app.include_router(notifications.router, prefix="/api")


# Seed data if empty
@app.on_event("startup")
def seed_database():
    db = SessionLocal()
    try:
        # Seed Resources
        resource_count = db.query(models.Resource).count()
        if resource_count == 0:
            print("Database is empty. Seeding 10 dummy resources...")
            
            sample_resources = [
                models.Resource(
                    title="Introduction to Machine Learning (Unit 1)",
                    subject="Machine Learning",
                    unit="Unit 1",
                    tags=["Supervised Learning", "Regression", "Basics"],
                    description="Introductory notes covering linear regression, logistic regression, and performance metrics.",
                    drive_url="https://drive.google.com/file/d/1dummy-ml-unit1/view",
                    uploaded_by="dr.prasad@aiml.edu",
                    created_at=datetime.now(timezone.utc) - timedelta(days=10)
                ),
                models.Resource(
                    title="Decision Trees & Random Forests (Unit 2)",
                    subject="Machine Learning",
                    unit="Unit 2",
                    tags=["Ensemble Learning", "Classification", "Trees"],
                    description="Detailed explanation of information gain, entropy, Gini index, and ensemble methods.",
                    drive_url="https://drive.google.com/file/d/1dummy-ml-unit2/view",
                    uploaded_by="dr.prasad@aiml.edu",
                    created_at=datetime.now(timezone.utc) - timedelta(days=9)
                ),
                models.Resource(
                    title="Support Vector Machines & Kernel Tricks",
                    subject="Machine Learning",
                    unit="Unit 3",
                    tags=["SVM", "Kernels", "Optimization"],
                    description="Mathematical formulation of SVMs, support vectors, and soft-margin optimization.",
                    drive_url="https://drive.google.com/file/d/1dummy-ml-unit3/view",
                    uploaded_by="dr.prasad@aiml.edu",
                    created_at=datetime.now(timezone.utc) - timedelta(days=8)
                ),
                models.Resource(
                    title="Convolutional Neural Networks (CNNs) Guide",
                    subject="Deep Learning",
                    unit="Unit 2",
                    tags=["CNN", "Computer Vision", "PyTorch"],
                    description="Comprehensive guide to convolutions, pooling layers, feature maps, and architectures like ResNet.",
                    drive_url="https://drive.google.com/file/d/1dummy-dl-cnn/view",
                    uploaded_by="dr.kavitha@aiml.edu",
                    created_at=datetime.now(timezone.utc) - timedelta(days=7)
                ),
                models.Resource(
                    title="Recurrent Neural Networks & LSTMs",
                    subject="Deep Learning",
                    unit="Unit 3",
                    tags=["RNN", "LSTM", "Sequential Data"],
                    description="Covering vanishing gradients, exploding gradients, and gated architectures.",
                    drive_url="https://drive.google.com/file/d/1dummy-dl-rnn/view",
                    uploaded_by="dr.kavitha@aiml.edu",
                    created_at=datetime.now(timezone.utc) - timedelta(days=6)
                ),
                models.Resource(
                    title="Attention Is All You Need (Paper Study)",
                    subject="Research Papers",
                    unit="Unit 1",
                    tags=["Transformers", "Attention", "Paper Summary"],
                    description="Annotated study copy of the seminal Transformer architecture research paper.",
                    drive_url="https://drive.google.com/file/d/1dummy-paper-attention/view",
                    uploaded_by="admin@aiml.edu",
                    created_at=datetime.now(timezone.utc) - timedelta(days=5)
                ),
                models.Resource(
                    title="Generative Adversarial Networks (GANs)",
                    subject="Research Papers",
                    unit="Unit 2",
                    tags=["GAN", "Generative AI", "Research"],
                    description="Research slides explaining generator-discriminator game theory and loss formulations.",
                    drive_url="https://drive.google.com/file/d/1dummy-paper-gan/view",
                    uploaded_by="admin@aiml.edu",
                    created_at=datetime.now(timezone.utc) - timedelta(days=4)
                ),
                models.Resource(
                    title="Tokenization and BERT Embeddings",
                    subject="NLP",
                    unit="Unit 1",
                    tags=["NLP", "Tokenization", "BERT", "Embeddings"],
                    description="Lab code and notes detailing WordPiece tokenizers and extracting sentence features via BERT.",
                    drive_url="https://drive.google.com/file/d/1dummy-nlp-bert/view",
                    uploaded_by="dr.kavitha@aiml.edu",
                    created_at=datetime.now(timezone.utc) - timedelta(days=3)
                ),
                models.Resource(
                    title="Python NumPy & Pandas for AI Developers",
                    subject="Python",
                    unit="Unit 1",
                    tags=["Python", "NumPy", "Pandas", "Basics"],
                    description="Bootcamp exercises for vector math, broadcasting, dataframe queries, and data cleaning.",
                    drive_url="https://drive.google.com/file/d/1dummy-py-bootcamp/view",
                    uploaded_by="dr.prasad@aiml.edu",
                    created_at=datetime.now(timezone.utc) - timedelta(days=2)
                ),
                models.Resource(
                    title="FastAPI Web Framework with Async Databases",
                    subject="Python",
                    unit="Unit 2",
                    tags=["FastAPI", "Python", "Web Development", "Async"],
                    description="Creating production-ready asynchronous API services with automatic OpenAPI documentation.",
                    drive_url="https://drive.google.com/file/d/1dummy-py-fastapi/view",
                    uploaded_by="admin@aiml.edu",
                    created_at=datetime.now(timezone.utc) - timedelta(days=1)
                )
            ]
            db.bulk_save_objects(sample_resources)
            db.commit()
            print("Successfully seeded 10 sample resources.")

        # Seed Announcements
        announcement_count = db.query(models.Announcement).count()
        if announcement_count == 0:
            print("Seeding dummy announcements...")
            sample_announcements = [
                models.Announcement(
                    title="Welcome to AIML Department Portal!",
                    body="We are thrilled to launch the AIML Connect system. You can browse resources, read announcements, and view timetables.",
                    author="admin@aiml.edu",
                    priority="high",
                    created_at=datetime.now(timezone.utc) - timedelta(days=10)
                ),
                models.Announcement(
                    title="Midterm Examinations Schedule",
                    body="The midterm examinations for AIML students will commence next Monday. Please review the updated timetables for classroom locations and dates.",
                    author="dr.prasad@aiml.edu",
                    priority="high",
                    created_at=datetime.now(timezone.utc) - timedelta(days=4)
                ),
                models.Announcement(
                    title="Guest Lecture on Generative AI",
                    body="Join us for an exciting guest lecture by Dr. Sarah Jenkins on the future of Large Language Models and Diffusion Systems. Venue: Seminar Hall 2.",
                    author="dr.kavitha@aiml.edu",
                    priority="info",
                    created_at=datetime.now(timezone.utc) - timedelta(days=2)
                ),
            ]
            db.bulk_save_objects(sample_announcements)
            db.commit()
            print("Successfully seeded 3 announcements.")

        # Seed Events
        event_count = db.query(models.Event).count()
        if event_count == 0:
            print("Seeding dummy events...")
            sample_events = [
                models.Event(
                    title="AIML Hackathon 2026",
                    description="A 24-hour coding sprint to build innovative solutions using AI and ML. Prizes worth $5000 up for grabs!",
                    venue="Main Innovation Lab",
                    event_date=datetime.now(timezone.utc) + timedelta(days=3),
                    created_at=datetime.now(timezone.utc) - timedelta(days=5)
                ),
                models.Event(
                    title="Deep Learning Bootcamp",
                    description="An intensive 2-day hands-on workshop covering Convolutional Networks, Transformers, and PyTorch deployment.",
                    venue="Computing Center 4",
                    event_date=datetime.now(timezone.utc) + timedelta(days=7),
                    created_at=datetime.now(timezone.utc) - timedelta(days=3)
                ),
                models.Event(
                    title="Annual Project Exhibition",
                    description="Come witness the capstone projects of our final year AIML students, judged by industry veterans.",
                    venue="Exhibition Hall A",
                    event_date=datetime.now(timezone.utc) + timedelta(days=14),
                    created_at=datetime.now(timezone.utc) - timedelta(days=1)
                ),
            ]
            db.bulk_save_objects(sample_events)
            db.commit()
            print("Successfully seeded 3 events.")

        # Seed Timetables
        timetable_count = db.query(models.Timetable).count()
        if timetable_count == 0:
            print("Seeding dummy timetables...")
            sample_timetables = [
                models.Timetable(
                    subject="Machine Learning Lab",
                    faculty_name="Dr. Prasad",
                    day_of_week="Monday",
                    time_slot="09:00 AM - 11:00 AM",
                    class_name="AIML 3rd Year A",
                    created_at=datetime.now(timezone.utc) - timedelta(days=8)
                ),
                models.Timetable(
                    subject="Deep Learning (Theory)",
                    faculty_name="Dr. Kavitha",
                    day_of_week="Tuesday",
                    time_slot="11:15 AM - 12:15 PM",
                    class_name="AIML 3rd Year A",
                    created_at=datetime.now(timezone.utc) - timedelta(days=7)
                ),
                models.Timetable(
                    subject="Natural Language Processing",
                    faculty_name="Dr. Kavitha",
                    day_of_week="Wednesday",
                    time_slot="02:00 PM - 03:00 PM",
                    class_name="AIML 4th Year B",
                    created_at=datetime.now(timezone.utc) - timedelta(days=6)
                ),
                models.Timetable(
                    subject="Python Programming & AI Basics",
                    faculty_name="Dr. Prasad",
                    day_of_week="Thursday",
                    time_slot="09:00 AM - 10:00 AM",
                    class_name="AIML 1st Year C",
                    created_at=datetime.now(timezone.utc) - timedelta(days=5)
                ),
            ]
            db.bulk_save_objects(sample_timetables)
            db.commit()
            print("Successfully seeded 4 timetables.")

    except Exception as e:
        print(f"Error seeding database: {e}")
    finally:
        db.close()


@app.get("/")
def read_root():
    return {"message": "AIML Connect Resource Library API is operational."}
