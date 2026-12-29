"use client";

import {
  AlertDialog,
  Button,
  Description,
  ErrorMessage,
  Spinner,
} from "@heroui/react";
import type React from "react";
import { type ReactNode, useState } from "react";

interface ConfirmationButtonProps {
  cancelText?: string;
  confirmText?: string;
  description: string;
  isOpen?: boolean;
  onConfirm: () => void | Promise<void>;
  onOpenChange?: (open: boolean) => void;
  title: string;
  trigger: ReactNode;
}

export const ConfirmButton: React.FC<ConfirmationButtonProps> = ({
  trigger,
  title,
  description,
  isOpen,
  onOpenChange,
  onConfirm,
  cancelText = "Cancel",
  confirmText = "Confirm",
}) => {
  const [open, setInternalOpen] = useState(false);
  const setOpen = (next: boolean) => {
    if (isOpen === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  };
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  const handleOpenChange = (next: boolean) => {
    if (loading) return;
    if (next) setError(undefined);
    setOpen(next);
  };
  const contents = (
    <AlertDialog.Container>
      <AlertDialog.Dialog>
        <AlertDialog.Header>
          <AlertDialog.Heading>{title}</AlertDialog.Heading>
          <Description>{description}</Description>
        </AlertDialog.Header>
        {error && <ErrorMessage role="alert">{error}</ErrorMessage>}
        <AlertDialog.Footer>
          <Button isDisabled={loading} slot="close" variant="secondary">
            {cancelText}
          </Button>
          <Button
            isPending={loading}
            onPress={async () => {
              if (loading) return;
              setLoading(true);
              setError(undefined);
              try {
                await onConfirm();
                setOpen(false);
              } catch (error) {
                setError(
                  error instanceof Error ? error.message : String(error)
                );
              } finally {
                setLoading(false);
              }
            }}
          >
            {loading && (
              <Spinner aria-hidden="true" color="current" size="sm" />
            )}
            {confirmText}
          </Button>
        </AlertDialog.Footer>
      </AlertDialog.Dialog>
    </AlertDialog.Container>
  );

  if (trigger == null) {
    return (
      <AlertDialog.Backdrop isOpen={isOpen} onOpenChange={handleOpenChange}>
        {contents}
      </AlertDialog.Backdrop>
    );
  }
  return (
    <AlertDialog isOpen={isOpen ?? open} onOpenChange={handleOpenChange}>
      {trigger}
      <AlertDialog.Backdrop>{contents}</AlertDialog.Backdrop>
    </AlertDialog>
  );
};
