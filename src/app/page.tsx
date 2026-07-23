"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Sidebar, { NavTab } from "@/components/Sidebar";
import Header from "@/components/Header";
import { ToastProvider, useToast } from "@/components/Toast";
import DashboardView from "@/components/DashboardView";
import AttendanceView from "@/components/AttendanceView";
import CoursesView from "@/components/CoursesView";
import AssignmentsView from "@/components/AssignmentsView";
import ProjectsView from "@/components/ProjectsView";
import StudentsView from "@/components/StudentsView";
import FacultyView from "@/components/FacultyView";
import FinanceView from "@/components/FinanceView";
import AnnouncementsView from "@/components/AnnouncementsView";
import { UserProfile } from "@/types/erp";

function ERPShell() {
  const router = useRouter();
  const { showToast } = useToast();
  const [currentTab, setCurrentTab] = useState<NavTab>("dashboard");
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [booting, setBooting] = useState(true);

  // On mount, restore session from localStorage + verify with the server.
  useEffect(() => {
    const savedEmail = window.localStorage.getItem("vscms-user-email");
    if (!savedEmail) {
      // No session — hard-redirect so it works reliably in all iframe/proxy contexts.
      window.location.replace("/login");
      return;
    }

    // Safety net: if the API hangs for 8 s, give up and go to login.
    const timeout = setTimeout(() => {
      window.localStorage.removeItem("vscms-user-email");
      window.location.replace("/login");
    }, 8000);

    (async () => {
      try {
        const res = await fetch(`/api/auth/me?email=${encodeURIComponent(savedEmail)}`);
        const data = await res.json();
        if (!data.user) {
          window.localStorage.removeItem("vscms-user-email");
          window.location.replace("/login");
          return;
        }
        setCurrentUser(data.user);
      } catch {
        window.location.replace("/login");
      } finally {
        clearTimeout(timeout);
        setBooting(false);
      }
    })();
  }, []);

  const fetchStats = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/dashboard/stats");
      const data = await res.json();
      setStats(data);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser) fetchStats();
  }, [currentUser, fetchStats]);

  const handleSwitchRoleQuick = async (
    role: "admin" | "faculty" | "student",
    email?: string
  ) => {
    const defaultPw = role;
    const targetEmail = email || (
      role === "admin"
        ? "director@vscms.edu"
        : role === "faculty"
        ? "e.rostova@vscms.edu"
        : "aarav.r@vscms.edu"
    );
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, password: defaultPw }),
      });
      const data = await res.json();
      if (data.user) {
        setCurrentUser(data.user);
        window.localStorage.setItem("vscms-user-email", data.user.email);
        showToast(`Switched to ${data.user.fullName}`, "info");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = () => {
    window.localStorage.removeItem("vscms-user-email");
    router.replace("/login");
  };

  if (booting || !currentUser) {
    return (
      <div className="min-h-screen bg-paper text-ink flex items-center justify-center">
        <div className="border-2 border-ink hard-red bg-paper px-6 py-4 flex items-center gap-3">
          <span className="inline-block w-3 h-3 bg-brand live-dot" />
          <span className="font-mono-x text-xs tracking-[0.3em] uppercase">
            Verifying credentials…
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper text-ink flex font-sans antialiased">
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        currentUser={currentUser}
        onSwitchUserModal={handleSignOut}
      />

      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto">
        <Header
          currentUser={currentUser}
          onSwitchRoleQuick={handleSwitchRoleQuick}
          onRefreshData={fetchStats}
          isLoading={isLoading}
          onOpenQuickAction={() => setCurrentTab("attendance")}
        />

        <main className="p-6 md:p-8 max-w-7xl w-full mx-auto pb-16">
          {currentTab === "dashboard" && (
            <DashboardView stats={stats} currentUser={currentUser} onNavigate={setCurrentTab} />
          )}
          {currentTab === "attendance" && <AttendanceView currentUser={currentUser} />}
          {currentTab === "courses" && <CoursesView currentUser={currentUser} />}
          {currentTab === "assignments" && <AssignmentsView currentUser={currentUser} />}
          {currentTab === "projects" && <ProjectsView currentUser={currentUser} />}
          {currentTab === "students" && <StudentsView currentUser={currentUser} />}
          {currentTab === "faculty" && <FacultyView currentUser={currentUser} />}
          {currentTab === "finance" && <FinanceView currentUser={currentUser} />}
          {currentTab === "announcements" && <AnnouncementsView currentUser={currentUser} />}
        </main>
      </div>
    </div>
  );
}

export default function ERPApp() {
  return (
    <ToastProvider>
      <ERPShell />
    </ToastProvider>
  );
}
