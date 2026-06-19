"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";

export default function UnauthorizedPage() {
  // SEO title tag update
  useEffect(() => {
    document.title = "Access Denied | AIML Connect";
  }, []);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-900 text-slate-100 p-6 relative overflow-hidden">
      {/* Background patterns */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-25"></div>
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-red-500 rounded-full mix-blend-screen filter blur-3xl opacity-10 animate-pulse"></div>

      <div className="relative z-10 max-w-md w-full text-center space-y-6 bg-slate-950 p-8 rounded-2xl border border-slate-800 shadow-2xl backdrop-blur-md">
        <div className="flex justify-center">
          <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl">
            <ShieldAlert className="h-12 w-12 text-red-500" />
          </div>
        </div>
        
        <div className="space-y-2">
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-red-400 to-pink-500 bg-clip-text text-transparent">
            Access Denied
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed">
            You do not have the required permissions to view this resource. If you believe this is a mistake, please contact the administrator.
          </p>
        </div>

        <div className="pt-4">
          <Link
            href="/dashboard"
            className="inline-flex w-full items-center justify-center gap-2 h-11 px-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-md shadow-indigo-600/10 transition-all duration-200 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
