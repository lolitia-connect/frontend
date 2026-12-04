"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@heroui/react";
import { GripVertical } from "lucide-react";
import type { ReactNode } from "react";

function SortableItem({
  id,
  label,
  disabled,
  children,
}: {
  id: string;
  label: string;
  disabled: boolean;
  children: (handle: ReactNode) => ReactNode;
}) {
  const sortable = useSortable({ id, disabled });
  const handle = (
    <Button
      {...sortable.attributes}
      {...sortable.listeners}
      aria-label={label}
      className="shrink-0 cursor-grab touch-none active:cursor-grabbing"
      isDisabled={disabled}
      isIconOnly
      ref={sortable.setActivatorNodeRef}
      size="sm"
      type="button"
      variant="ghost"
    >
      <GripVertical className="size-4" />
    </Button>
  );
  return (
    <div
      ref={sortable.setNodeRef}
      style={{
        transform: CSS.Transform.toString(
          sortable.transform && { ...sortable.transform, x: 0 }
        ),
        transition: sortable.transition,
      }}
    >
      {children(handle)}
    </div>
  );
}

export function SortableList<T extends { id: string | number }>({
  items,
  disabled = false,
  label,
  onReorder,
  children,
}: {
  items: T[];
  disabled?: boolean;
  label: (item: T) => string;
  onReorder: (ids: string[]) => void;
  children: (item: T, handle: ReactNode) => ReactNode;
}) {
  const ids = items.map((item) => String(item.id));
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  return (
    <DndContext
      collisionDetection={(args) =>
        args.pointerCoordinates ? pointerWithin(args) : closestCenter(args)
      }
      onDragEnd={({ active, over }) => {
        if (disabled || !over || active.id === over.id) return;
        const from = ids.indexOf(String(active.id));
        const to = ids.indexOf(String(over.id));
        if (from >= 0 && to >= 0) onReorder(arrayMove(ids, from, to));
      }}
      sensors={sensors}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {items.map((item) => (
          <SortableItem
            disabled={disabled || ids.length < 2}
            id={String(item.id)}
            key={item.id}
            label={label(item)}
          >
            {(handle) => children(item, handle)}
          </SortableItem>
        ))}
      </SortableContext>
    </DndContext>
  );
}
