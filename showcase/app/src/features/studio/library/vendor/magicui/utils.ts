import clsx, { type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// The upstream cn export only; no Next metadata or site configuration.
export function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }
