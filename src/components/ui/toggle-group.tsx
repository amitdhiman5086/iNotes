"use client"

import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group"
import { cn } from "cn"

function ToggleGroup({ className, ...props }: ToggleGroupPrimitive.Props) {
  return (
    <ToggleGroupPrimitive
      data-slot="toggle-group"
      className={cn(
        "group/toggle-group inline-flex w-fit items-center rounded-lg bg-muted p-[3px]",
        className
      )}
      {...props}
    />
  )
}

export { ToggleGroup }
