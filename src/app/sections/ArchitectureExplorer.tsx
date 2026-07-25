"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import {
  Database,
  Table,
  Link2,
  ChevronRight,
  Server,
  Shield,
  Layers,
} from "lucide-react";
import { useLandingLocale } from "@/components/providers/LandingLocaleProvider";

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

const stagger = {
  visible: { transition: { staggerChildren: 0.06 } },
};

type Model = {
  name: string;
  fields: string[];
  relations: string[];
  count: number;
};

const atsModels: Model[] = [
  {
    name: "Candidate",
    fields: ["id", "name", "email", "phone", "resumeUrl", "skills", "experience", "education", "source", "createdAt"],
    relations: ["Applications", "Interviews", "Emails"],
    count: 1,
  },
  {
    name: "Job",
    fields: ["id", "title", "description", "department", "location", "salaryRange", "status", "postedAt", "companyId"],
    relations: ["Applications", "PipelineStages", "Emails"],
    count: 1,
  },
  {
    name: "Application",
    fields: ["id", "candidateId", "jobId", "stageId", "score", "notes", "appliedAt"],
    relations: ["Candidate", "Job", "Stage", "Interviews"],
    count: 1,
  },
  {
    name: "PipelineStage",
    fields: ["id", "name", "order", "color", "jobId", "companyId"],
    relations: ["Job", "Applications"],
    count: 1,
  },
  {
    name: "Interview",
    fields: ["id", "applicationId", "interviewerId", "scheduledAt", "duration", "score", "feedback", "status"],
    relations: ["Application", "Interviewer"],
    count: 1,
  },
  {
    name: "EmailTemplate",
    fields: ["id", "name", "subject", "body", "variables", "companyId", "createdAt"],
    relations: ["Company", "Emails"],
    count: 1,
  },
];

const hrmsModels: Model[] = [
  {
    name: "Employee",
    fields: ["id", "userId", "employeeId", "departmentId", "designationId", "joinDate", "managerId", "status"],
    relations: ["User", "Department", "Designation", "Attendance", "Leaves", "Payroll"],
    count: 1,
  },
  {
    name: "Department",
    fields: ["id", "name", "code", "description", "companyId", "headId"],
    relations: ["Employees", "Company"],
    count: 1,
  },
  {
    name: "Attendance",
    fields: ["id", "employeeId", "date", "checkIn", "checkOut", "status", "hoursWorked", "overtime"],
    relations: ["Employee", "Shift"],
    count: 1,
  },
  {
    name: "Leave",
    fields: ["id", "employeeId", "type", "startDate", "endDate", "reason", "status", "approvedById"],
    relations: ["Employee", "Approver"],
    count: 1,
  },
  {
    name: "Payroll",
    fields: ["id", "employeeId", "month", "basic", "hra", "allowances", "deductions", "netPay", "tds"],
    relations: ["Employee", "TaxDeclarations"],
    count: 1,
  },
  {
    name: "PerformanceReview",
    fields: ["id", "employeeId", "reviewerId", "cycle", "rating", "goals", "feedback", "status"],
    relations: ["Employee", "Reviewer"],
    count: 1,
  },
];

const sharedModels: Model[] = [
  {
    name: "Company",
    fields: ["id", "name", "slug", "logoUrl", "settings", "plan", "createdAt"],
    relations: ["Users", "Jobs", "Employees", "Departments"],
    count: 1,
  },
  {
    name: "User",
    fields: ["id", "email", "passwordHash", "role", "companyId", "isActive", "lastLogin"],
    relations: ["Company", "Employee", "Interviews"],
    count: 1,
  },
];

const STAT_ICONS = [Server, Database, Shield, Layers];

function ModelCard({
  model,
  index,
  accent,
  t,
}: {
  model: Model;
  index: number;
  accent: string;
  t: (key: string, vars?: Record<string, string>) => string;
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <motion.div
      variants={fadeUp}
      custom={index}
      className="glass-card rounded-xl p-4 cursor-pointer transition-all duration-300 hover:bg-white/[0.06] hover:border-white/10 group/model"
      onClick={() => setExpanded(!expanded)}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2.5">
          <Table className={`w-4 h-4 ${accent}`} />
          <span className="text-sm font-bold text-white">{model.name}</span>
        </div>
        <ChevronRight
          className={`w-3.5 h-3.5 text-white/55 transition-transform duration-300 group-hover/model:text-brand-300 ${expanded ? "rotate-90" : ""}`}
        />
      </div>
      {expanded && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="pt-2 border-t border-white/5"
        >
          <div className="space-y-2">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-white/55 font-semibold mb-1.5">{t("architecture.fieldsLabel")}</p>
              <div className="flex flex-wrap gap-1">
                {model.fields.map((f) => (
                  <span key={f} className="px-1.5 py-0.5 rounded text-[10px] glass text-white/45 font-mono">
                    {f}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-white/55 font-semibold mb-1.5 flex items-center gap-1">
                <Link2 className="w-3 h-3" /> {t("architecture.relationsLabel")}
              </p>
              <div className="flex flex-wrap gap-1">
                {model.relations.map((r) => (
                  <span key={r} className="px-1.5 py-0.5 rounded text-[10px] glass text-white/45">
                    {r}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      )}
      {!expanded && (
        <p className="text-[10px] text-white/50 mt-1">
          {t("architecture.fieldsCount", {
            fields: String(model.fields.length),
            relations: String(model.relations.length),
          })}
        </p>
      )}
    </motion.div>
  );
}

export default function ArchitectureExplorer() {
  const { t } = useLandingLocale();
  const [activeTab, setActiveTab] = useState<"ats" | "hrms" | "shared">("ats");
  const models = activeTab === "ats" ? atsModels : activeTab === "hrms" ? hrmsModels : sharedModels;
  const accent = activeTab === "ats" ? "text-brand-300" : activeTab === "hrms" ? "text-accent-cyan" : "text-accent-emerald";

  const tabs = [
    { key: "ats" as const, label: t("architecture.tabs.ats"), count: atsModels.length },
    { key: "hrms" as const, label: t("architecture.tabs.hrms"), count: hrmsModels.length },
    { key: "shared" as const, label: t("architecture.tabs.shared"), count: sharedModels.length },
  ];

  const stats = STAT_ICONS.map((icon, i) => ({
    icon,
    label: t(`architecture.stats.${i}.label`),
    value: t(`architecture.stats.${i}.value`),
    color: ["text-accent-cyan", "text-brand-300", "text-accent-emerald", "text-accent-amber"][i],
  }));

  return (
    <section id="architecture" className="py-16 sm:py-24 lg:py-28 relative overflow-x-clip">
      <div className="section-divider" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-strong mb-5">
            <Database className="w-3.5 h-3.5 text-brand-300" />
            <span className="text-[11px] font-semibold tracking-widest text-white/60 uppercase">
              {t("architecture.badge")}
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-5">
            {t("architecture.title")}{" "}
            <span className="gradient-text">{t("architecture.titleHighlight")}</span>
          </h2>
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-white/60 px-2">
            {t("architecture.sub")}
          </p>
        </motion.div>

        {/* Tabs */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="flex justify-center mb-10 px-2"
        >
          <div className="inline-flex flex-wrap justify-center p-1 rounded-xl glass-strong gap-1">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-3 sm:px-4 md:px-6 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-300 flex items-center gap-1 sm:gap-2 whitespace-nowrap ${
                  activeTab === tab.key
                    ? "bg-brand-500 text-white shadow-glow"
                    : "text-white/50 hover:text-white/90 hover:bg-white/5"
                }`}
              >
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.label.split(' ')[0]}</span>
                <span className={`text-[9px] sm:text-[10px] px-1 sm:px-1.5 py-0.5 rounded-full ${activeTab === tab.key ? "bg-white/20" : "glass text-white/60"}`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </motion.div>

        {/* Schema overview card */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mb-8"
        >
          <div className="glass-card rounded-2xl p-5 sm:p-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {stats.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="glass rounded-xl p-4 text-center group/stat transition-all duration-300 hover:bg-white/[0.04] hover:border-white/10">
                    <Icon className={`w-5 h-5 ${stat.color} mx-auto mb-2 transition-transform duration-300 group-hover/stat:scale-110`} />
                    <p className="text-lg font-extrabold text-white group-hover/stat:text-brand-200 transition-colors duration-300">{stat.value}</p>
                    <p className="text-[10px] text-white/60 uppercase tracking-wider">{stat.label}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* Model grid */}
        <motion.div
          key={activeTab}
          variants={stagger}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {models.map((model, i) => (
            <ModelCard key={model.name} model={model} index={i} accent={accent} t={t} />
          ))}
        </motion.div>

        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mt-10 text-center"
        >
        </motion.div>
      </div>
    </section>
  );
}
