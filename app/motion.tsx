"use client";
import { useEffect } from "react";
import { initMain } from "../lib/script/main";
import { projects } from "../lib/projects";
export default function Motion() {
  useEffect(() => initMain(projects), []);
  return null;
}
