import React, { useState, useEffect } from "react";
import { X, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EditProfileDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedData: {
    name: string;
    phone_number: string | null;
    photo_url: string | null;
    class_name: string | null;
  }) => Promise<void>;
  initialData: {
    name: string | null;
    phone_number: string | null;
    photo_url: string | null;
    class_name: string | null;
  };
}

export default function EditProfileDialog({ isOpen, onClose, onSave, initialData }: EditProfileDialogProps) {
  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [className, setClassName] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName(initialData.name || "");
      setPhoneNumber(initialData.phone_number || "");
      setPhotoUrl(initialData.photo_url || "");
      setClassName(initialData.class_name || "");
      setErrors({});
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) {
      newErrors.name = "Name is required.";
    }

    if (phoneNumber.trim()) {
      const phoneRegex = /^\+?[\d\s\-()]{7,20}$/;
      if (!phoneRegex.test(phoneNumber.trim())) {
        newErrors.phoneNumber = "Invalid phone number format (7 to 20 digits/spaces/dashes).";
      }
    }

    if (photoUrl.trim()) {
      if (!photoUrl.trim().startsWith("http://") && !photoUrl.trim().startsWith("https://")) {
        newErrors.photoUrl = "Photo URL must be a valid http:// or https:// URL.";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      await onSave({
        name: name.trim(),
        phone_number: phoneNumber.trim() || null,
        photo_url: photoUrl.trim() || null,
        class_name: className.trim() || null,
      });
      onClose();
    } catch (err: any) {
      console.error(err);
      const apiError = err?.response?.data?.detail || "Failed to update profile settings.";
      setErrors({ api: apiError });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop with premium glassmorphism blur */}
      <div 
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity duration-300"
        onClick={onClose}
      />
      
      {/* Dialog Content Container */}
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl transition-all duration-300 scale-100 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-6 py-4">
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 font-heading">Edit Profile Details</h3>
          <button 
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errors.api && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-500/10 text-rose-500 text-xs border border-rose-500/20">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errors.api}</span>
            </div>
          )}

          {/* Name Field */}
          <div className="space-y-1">
            <label htmlFor="name-input" className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`w-full rounded-lg border bg-transparent px-3 py-2 text-sm text-slate-850 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 ${
                errors.name ? "border-rose-500 focus:ring-rose-500" : "border-slate-200 dark:border-slate-700 focus:border-indigo-500"
              }`}
              placeholder="e.g. John Doe"
            />
            {errors.name && <p className="text-xs text-rose-500 font-medium">{errors.name}</p>}
          </div>

          {/* Class / Department Field */}
          <div className="space-y-1">
            <label htmlFor="classname-input" className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
              Class Name / Department (Optional)
            </label>
            <input
              id="classname-input"
              type="text"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 text-sm text-slate-850 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500"
              placeholder="e.g. AIML Section A"
            />
          </div>

          {/* Phone Number Field */}
          <div className="space-y-1">
            <label htmlFor="phone-input" className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
              Phone Number (Optional)
            </label>
            <input
              id="phone-input"
              type="text"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className={`w-full rounded-lg border bg-transparent px-3 py-2 text-sm text-slate-850 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 ${
                errors.phoneNumber ? "border-rose-500 focus:ring-rose-500" : "border-slate-200 dark:border-slate-700 focus:border-indigo-500"
              }`}
              placeholder="e.g. +1 234 567 8900"
            />
            {errors.phoneNumber && <p className="text-xs text-rose-500 font-medium">{errors.phoneNumber}</p>}
          </div>

          {/* Photo URL Field */}
          <div className="space-y-1">
            <label htmlFor="photo-input" className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
              Avatar Photo URL (Optional)
            </label>
            <input
              id="photo-input"
              type="text"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              className={`w-full rounded-lg border bg-transparent px-3 py-2 text-sm text-slate-850 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 ${
                errors.photoUrl ? "border-rose-500 focus:ring-rose-500" : "border-slate-200 dark:border-slate-700 focus:border-indigo-500"
              }`}
              placeholder="e.g. https://example.com/avatar.jpg"
            />
            {errors.photoUrl && <p className="text-xs text-rose-500 font-medium">{errors.photoUrl}</p>}
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="min-w-[80px]">
              {loading ? (
                <span className="flex items-center gap-1.5">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Saving
                </span>
              ) : (
                "Save Changes"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
