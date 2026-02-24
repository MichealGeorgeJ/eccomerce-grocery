'use client';

import { useState } from "react";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectItem,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SingleSelectWithAddProps {
  options: string[];
  value: string | undefined;
  onChange: (value: string) => void;
  placeholder?: string;
  addInputPlaceholder?: string;
  triggerClassName?: string;
}

export function SingleSelectWithAdd({
  options: initialOptions,
  value,
  onChange,
  placeholder = "Select option",
  addInputPlaceholder = "Add new option",
  triggerClassName,
}: SingleSelectWithAddProps) {
  const [options, setOptions] = useState(initialOptions);
  const [newOption, setNewOption] = useState("");
  const [justAdded, setJustAdded] = useState<string | null>(null);

  const addNewOption = () => {
    const trimmed = newOption.trim();
    if (trimmed && !options.includes(trimmed)) {
      // Add to top
      setOptions([trimmed, ...options]);
      setJustAdded(trimmed);

      // Only auto-select if nothing was selected before
      if (!value) {
        onChange(trimmed);
      }
      // If value exists (e.g. "Apple"), keep it selected

      setTimeout(() => setJustAdded(null), 1000);
    }
    setNewOption("");
  };

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn("w-full h-full", triggerClassName)} >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>

      <SelectContent>
        {/* Add New Option Row */}
        <div className="p-2 border-b border-gray-200 flex gap-2">
          <Input
            autoFocus
            placeholder={addInputPlaceholder}
            value={newOption}
            onChange={(e) => setNewOption(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addNewOption();
              }
            }}
            className="h-8 text-sm"
          />
          <Button
            size="sm"
            type="button"
            onClick={addNewOption}
            className="h-8 cursor-pointer bg-primary/80 hover:bg-primary hover:text-primary-foreground text-xs"
          >
            Add
          </Button>
        </div>

        {/* Options List */}
        <SelectGroup>
          {options.length === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground">
              No options yet.
            </div>
          ) : (
            options.map((item) => (
              <SelectItem key={item} value={item}>
                <span
                  className={cn(
                    "transition-colors",
                    justAdded === item && "font-medium text-primary"
                  )}
                >
                  {item}
                </span>
              </SelectItem>
            ))
          )}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}