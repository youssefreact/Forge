"use client";

import React from "react";
import type { ProjectTypeId, StoreBuild } from "@/types/estimator";

interface EstimatorPresetButtonProps {
  label: string;
  preset: {
    type: ProjectTypeId;
    items: string[];
    storeBuild?: StoreBuild;
  };
}

export default function EstimatorPresetButton({
  label,
  preset,
}: EstimatorPresetButtonProps) {
  const handleClick = () => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(
      new CustomEvent("estimator:apply-preset", { detail: preset })
    );
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/15 transition-colors cursor-pointer"
    >
      <span>{label}</span>
    </button>
  );
}
