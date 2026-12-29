import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { getApiErrorCode, getApiErrorMessage } from "@/lib/apiError";
import { passwordSchema } from "@/lib/password";
import { changePassword } from "@/services/authService";

const schema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((values) => values.newPassword !== values.currentPassword, {
    path: ["newPassword"],
    message: "The new password must be different from the current one",
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

// Igual que en Login: sin strictNullChecks, z.infer marca los campos como opcionales.
interface FormValues {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const EMPTY: FormValues = { currentPassword: "", newPassword: "", confirmPassword: "" };

const FIELDS = [
  { name: "currentPassword", label: "Current Password", autoComplete: "current-password" },
  {
    name: "newPassword",
    label: "New Password",
    autoComplete: "new-password",
    help: "At least 8 characters, with uppercase, lowercase, a number and a special character.",
  },
  { name: "confirmPassword", label: "Confirm New Password", autoComplete: "new-password" },
] as const;

export const ChangePasswordForm = () => {
  const { toast } = useToast();
  const { updateTokens } = useAuth();
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: EMPTY });

  const mutation = useMutation({
    mutationFn: changePassword,
    onSuccess: (tokens) => {
      updateTokens(tokens);
      form.reset(EMPTY);
      toast({ title: "Password changed", description: "Your other sessions have been closed." });
    },
    onError: (error) => {
      const message = getApiErrorMessage(error, "Could not change your password. Please try again.");
      if (getApiErrorCode(error) === "INVALID_CURRENT_PASSWORD") {
        form.setError("currentPassword", { message }, { shouldFocus: true });
        return;
      }
      toast({ title: "Error", description: message, variant: "destructive" });
    },
  });

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(({ currentPassword, newPassword }) =>
          mutation.mutate({ currentPassword, newPassword })
        )}
        className="space-y-4 max-w-md"
      >
        {FIELDS.map(({ name, label, autoComplete, ...rest }) => (
          <FormField
            key={name}
            control={form.control}
            name={name}
            render={({ field }) => (
              <FormItem>
                <FormLabel>{label}</FormLabel>
                <FormControl>
                  <Input {...field} type="password" autoComplete={autoComplete} maxLength={128} />
                </FormControl>
                {"help" in rest && <FormDescription>{rest.help}</FormDescription>}
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? "Changing..." : "Change Password"}
        </Button>
      </form>
    </Form>
  );
};
