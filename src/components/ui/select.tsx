'use client';

import * as RadixSelect from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const EMPTY = '__empty__';

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

export function Select({
  value,
  onValueChange,
  options,
  placeholder = 'Select',
  className,
  disabled,
  size = 'md',
  'aria-label': ariaLabel,
}: {
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
  'aria-label'?: string;
}) {
  return (
    <RadixSelect.Root
      value={value === '' ? EMPTY : value}
      onValueChange={(next) => onValueChange(next === EMPTY ? '' : next)}
      disabled={disabled}
    >
      <RadixSelect.Trigger
        className={cn(
          'inline-flex w-full items-center justify-between gap-2 rounded-lg border border-line bg-canvas px-3 text-left text-sm text-ink outline-none transition hover:border-accent/60 focus-visible:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50 data-[placeholder]:text-muted',
          size === 'sm' ? 'h-8' : 'h-10',
          className,
        )}
        aria-label={ariaLabel}
      >
        <RadixSelect.Value placeholder={placeholder} />
        <RadixSelect.Icon>
          <ChevronDown size={14} className="shrink-0 text-muted" />
        </RadixSelect.Icon>
      </RadixSelect.Trigger>
      <RadixSelect.Portal>
        <RadixSelect.Content
          className="z-50 overflow-hidden rounded-lg border border-line bg-panel shadow-xl"
          position="popper"
          sideOffset={6}
        >
          <RadixSelect.Viewport className="max-h-64 min-w-[var(--radix-select-trigger-width)] p-1">
            {options.map((option) => {
              const itemValue = option.value === '' ? EMPTY : option.value;
              return (
                <RadixSelect.Item
                  key={itemValue}
                  value={itemValue}
                  disabled={option.disabled}
                  className="relative flex cursor-pointer items-center rounded-md py-2 pr-8 pl-3 text-sm text-ink outline-none select-none data-[disabled]:pointer-events-none data-[highlighted]:bg-panel-2 data-[disabled]:opacity-40"
                >
                  <RadixSelect.ItemText>{option.label}</RadixSelect.ItemText>
                  <RadixSelect.ItemIndicator className="absolute right-2 inline-flex text-accent">
                    <Check size={14} />
                  </RadixSelect.ItemIndicator>
                </RadixSelect.Item>
              );
            })}
          </RadixSelect.Viewport>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  );
}
