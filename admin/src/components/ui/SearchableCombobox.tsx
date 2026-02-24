// src/components/ui/SearchableCombobox.tsx
import React, { useState, useEffect } from 'react';
import { Loader2, ChevronDown, Check } from 'lucide-react';
import { useSearchableQuery } from '@/hooks/useSearchableQuery';
import { cn } from '@/lib/utils';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Button } from '@/components/ui/button';

type Option = { id: string | number; name: string };

interface SearchableComboboxProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  endpoint: '/admin/brands' | '/admin/categories';
  queryKey: string;
  triggerClassName?: string;
}

export const SearchableCombobox = ({
  value,
  onChange,
  placeholder,
  endpoint,
  queryKey,
  triggerClassName,
}: SearchableComboboxProps) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const { data: options = [], isFetching } = useSearchableQuery<Option>(
    queryKey,
    endpoint,
    search
  );

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {}, 300);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            'w-full justify-between font-normal text-slate-800',
            !value && 'text-muted-foreground',
            triggerClassName
          )}
        >
          {value
            ? options.find((opt) => opt.name === value)?.name || value
            : placeholder}
          <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        className="w-full p-0"
        align="start"
        style={{ width: 'var(--radix-popover-trigger-width)' }}
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search..."
            value={search}
            onValueChange={setSearch}
            className="h-9"
          />
<CommandList>
  {isFetching ? (
    <div className="flex items-center justify-center py-6">
      <Loader2 className="h-4 w-4 animate-spin" />
    </div>
  ) : (
    <>
      <CommandEmpty>No results found.</CommandEmpty>
      <CommandGroup>
        {(() => {
          const selectedOption = options.find((opt) => opt.name === value);
          const displayOptions = [
            // Prioritize selected value if not in results
            ...(selectedOption || !value ? [] : [{ id: 'selected', name: value }]),
            ...options,
            // Allow creating new entry from search
            ...(search && !options.some((opt) => opt.name.toLowerCase().includes(search.toLowerCase()))
              ? [{ id: 'new', name: search }]
              : []),
          ];

          // Deduplicate by name
          const uniqueMap = new Map();
          displayOptions.forEach((item) => {
            if (!uniqueMap.has(item.name)) {
              uniqueMap.set(item.name, item);
            }
          });
          const uniqueOptions = Array.from(uniqueMap.values());

          return uniqueOptions.map((option) => (
            <CommandItem
              key={option.id || option.name}
              value={option.name}
              onSelect={() => {
                onChange(option.name);
                setOpen(false);
                setSearch('');
              }}
              className="cursor-pointer"
            >
              <Check
                className={cn(
                  'mr-2 h-4 w-4',
                  value === option.name ? 'opacity-100' : 'opacity-0'
                )}
              />
              {option.name}
              {option.id === 'new' && (
                <span className="ml-auto pl-2 text-xs text-muted-foreground">
                  Press Enter to create
                </span>
              )}
            </CommandItem>
          ));
        })()}
      </CommandGroup>
    </>
  )}
</CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};