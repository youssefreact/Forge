"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  ChevronDownIcon,
  CheckIcon,
  MagnifyingGlassIcon,
  GlobeAltIcon,
} from "@heroicons/react/24/outline";
import type { EstimatorMarket } from "@/types/estimator";

interface CountrySelectProps {
  id?: string;
  labelId?: string;
  markets: EstimatorMarket[];
  value: string;
  otherLabel: string;
  isAr: boolean;
  onChange: (code: string) => void;
}

export default function CountrySelect({
  id = "estimator-market",
  labelId,
  markets,
  value,
  otherLabel,
  isAr,
  onChange,
}: CountrySelectProps) {
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const allOptions = useMemo(() => {
    const list = markets.map((m) => ({
      code: m.code,
      name: m.name,
      nameAr: m.nameAr,
      nameEn: m.nameEn,
      currency: m.currency,
      isOther: false,
    }));
    list.push({
      code: "OTHER",
      name: otherLabel,
      nameAr: otherLabel,
      nameEn: otherLabel,
      currency: "",
      isOther: true,
    });
    return list;
  }, [markets, otherLabel]);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allOptions;
    return allOptions.filter(
      (opt) =>
        opt.name.toLowerCase().includes(q) ||
        opt.nameAr.toLowerCase().includes(q) ||
        opt.nameEn.toLowerCase().includes(q) ||
        opt.code.toLowerCase().includes(q) ||
        opt.currency.toLowerCase().includes(q)
    );
  }, [allOptions, query]);

  const selectedOption =
    allOptions.find((o) => o.code === value) ?? allOptions[0];

  useEffect(() => {
    if (open) {
      const idx = filteredOptions.findIndex((o) => o.code === value);
      setActiveIndex(idx >= 0 ? idx : 0);
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    } else {
      setQuery("");
    }
  }, [open, value]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  const selectOption = (code: string) => {
    onChange(code);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) =>
        filteredOptions.length === 0 ? 0 : (prev + 1) % filteredOptions.length
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        filteredOptions.length === 0
          ? 0
          : (prev - 1 + filteredOptions.length) % filteredOptions.length
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filteredOptions[activeIndex];
      if (target) selectOption(target.code);
    }
  };

  return (
    <div ref={containerRef} className="relative" onKeyDown={handleKeyDown}>
      {/* Custom Trigger Button */}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-labelledby={labelId}
        onClick={() => setOpen((o) => !o)}
        className={`w-full flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-start transition-all cursor-pointer outline-none ${
          open
            ? "border-primary ring-2 ring-primary/20 bg-white dark:bg-gray-900 shadow-sm"
            : "border-gray-300/90 dark:border-gray-700 bg-white dark:bg-gray-900 hover:border-primary/50"
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {selectedOption.isOther ? (
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
              <GlobeAltIcon className="h-4 w-4" />
            </span>
          ) : (
            <span className="inline-flex h-8 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 font-mono text-[11px] font-extrabold text-primary tracking-wider">
              {selectedOption.code}
            </span>
          )}

          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
            <span className="text-sm font-semibold text-gray-900 dark:text-white truncate">
              {selectedOption.name}
            </span>
            {selectedOption.currency && (
              <bdi
                dir="ltr"
                className="inline-flex items-center rounded-md bg-gray-100 dark:bg-gray-800 px-2 py-0.5 font-mono text-[11px] font-bold text-gray-600 dark:text-gray-300"
              >
                {selectedOption.currency}
              </bdi>
            )}
          </div>
        </div>

        <ChevronDownIcon
          className={`h-4 w-4 shrink-0 text-gray-500 dark:text-gray-400 transition-transform duration-200 ${
            open ? "rotate-180 text-primary" : ""
          }`}
        />
      </button>

      {/* Dropdown Panel */}
      {open && (
        <div className="absolute z-50 mt-2 w-full rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0d1526] shadow-2xl shadow-black/15 dark:shadow-black/60 overflow-hidden">
          {/* Search Input */}
          <div className="border-b border-gray-100 dark:border-gray-800 p-2.5">
            <div className="relative flex items-center">
              <MagnifyingGlassIcon className="pointer-events-none absolute start-3 h-4 w-4 text-gray-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                placeholder={
                  isAr
                    ? "ابحث بالبلد أو العملة (مثل مصر، SAR، USD)..."
                    : "Search country or currency (e.g. Egypt, SAR, USD)..."
                }
                aria-label={
                  isAr ? "ابحث في قائمة الدول" : "Search countries"
                }
                className="w-full rounded-xl border border-gray-200 dark:border-gray-700/80 bg-gray-50 dark:bg-gray-900/70 ps-9 pe-3 py-2 text-xs sm:text-sm text-gray-900 dark:text-white placeholder:text-gray-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          {/* Options List */}
          <ul
            id={listboxId}
            role="listbox"
            aria-labelledby={labelId}
            className="max-h-72 overflow-y-auto p-1.5 space-y-0.5"
          >
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-6 text-center text-xs text-gray-500 dark:text-gray-400">
                {isAr
                  ? "لا توجد نتائج مطابقة لبحثك."
                  : "No matching countries found."}
              </li>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = opt.code === value;
                const isActive = idx === activeIndex;
                return (
                  <li
                    key={opt.code}
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => selectOption(opt.code)}
                    className={`w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm cursor-pointer transition-colors ${
                      opt.isOther ? "mt-1 border-t border-gray-100 dark:border-gray-800 pt-3" : ""
                    } ${
                      isSelected
                        ? "bg-primary/12 text-primary font-semibold"
                        : isActive
                          ? "bg-gray-100 dark:bg-gray-800/80 text-gray-900 dark:text-white"
                          : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {opt.isOther ? (
                        <span className="inline-flex h-7 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
                          <GlobeAltIcon className="h-3.5 w-3.5" />
                        </span>
                      ) : (
                        <span
                          className={`inline-flex h-7 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-[10px] font-extrabold tracking-wider ${
                            isSelected
                              ? "bg-primary text-white"
                              : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300"
                          }`}
                        >
                          {opt.code}
                        </span>
                      )}

                      <span className="truncate text-xs sm:text-sm">
                        {opt.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {opt.currency && (
                        <bdi
                          dir="ltr"
                          className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                            isSelected
                              ? "bg-primary/15 text-primary"
                              : "text-gray-500 dark:text-gray-400"
                          }`}
                        >
                          {opt.currency}
                        </bdi>
                      )}
                      <span className="inline-flex h-4 w-4 items-center justify-center shrink-0">
                        {isSelected && (
                          <CheckIcon className="h-4 w-4 text-primary" />
                        )}
                      </span>
                    </div>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
