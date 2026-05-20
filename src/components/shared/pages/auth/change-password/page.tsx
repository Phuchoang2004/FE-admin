import { useState } from "react";
import { Lock, KeyRound, Loader2, Eye, EyeOff, Check, X, ArrowLeft } from "lucide-react";
import { Button } from "../../../../ui/button";
import { Input } from "../../../../ui/input";
import { Label } from "../../../../ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../../ui/card";
import { changePassword } from "../../../../../lib/api/auth";
import { toast } from "sonner";

interface ChangePasswordPageProps {
  onBack: () => void;
  onSuccess?: () => void;
}

export function ChangePasswordPage({ onBack, onSuccess }: ChangePasswordPageProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const passwordRequirements = [
    { label: "At least 8 characters", met: newPassword.length >= 8 },
    { label: "One uppercase letter", met: /[A-Z]/.test(newPassword) },
    { label: "One lowercase letter", met: /[a-z]/.test(newPassword) },
    { label: "One number", met: /\d/.test(newPassword) },
    { label: "One special character (@$!%*?&)", met: /[@$!%*?&]/.test(newPassword) },
  ];
  const passwordValid = passwordRequirements.every((r) => r.met);
  const passwordsMatch = newPassword === confirmPassword && confirmPassword.length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!passwordValid) {
      setError("Your new password doesn't meet the requirements.");
      return;
    }
    if (!passwordsMatch) {
      setError("New passwords do not match.");
      return;
    }
    if (currentPassword === newPassword) {
      setError("Your new password must be different from the current one.");
      return;
    }

    setIsLoading(true);
    try {
      const message = await changePassword({ currentPassword, newPassword });
      toast.success(message || "Password changed successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      onSuccess?.();
    } catch (err: any) {
      const message =
        err.response?.data?.message || err.message || "Failed to change password.";
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const renderPasswordField = (
    id: string,
    label: string,
    value: string,
    setValue: (v: string) => void,
    show: boolean,
    setShow: (v: boolean) => void,
    placeholder: string,
  ) => (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <Input
            id={id}
            type={show ? "text" : "password"}
            placeholder={placeholder}
            className="pl-10"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            required
            disabled={isLoading}
          />
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="shrink-0 text-muted-foreground hover:text-foreground"
          onClick={() => setShow(!show)}
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-[600px] max-w-full">
        <Button
          variant="ghost"
          size="sm"
          className="mb-4 text-muted-foreground"
          onClick={onBack}
        >
          <ArrowLeft className="size-4 mr-2" />
          Back to profile
        </Button>
        <Card className="w-full shadow-xl">
          <CardHeader className="space-y-1 text-center pb-2">
            <div className="flex justify-center mb-3">
              <div className="bg-blue-500 rounded-full p-3 shadow-lg">
                <KeyRound className="size-6 text-white" />
              </div>
            </div>
            <CardTitle className="text-xl">Change Password</CardTitle>
            <CardDescription className="text-sm">
              Update your account password to keep it secure
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-3 pt-2">
            {error && (
              <div className="p-3 text-sm text-red-600 bg-red-50 dark:bg-red-900/20 dark:text-red-400 rounded-lg">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {renderPasswordField(
                "currentPassword",
                "Current Password",
                currentPassword,
                setCurrentPassword,
                showCurrent,
                setShowCurrent,
                "Enter your current password",
              )}
              {renderPasswordField(
                "newPassword",
                "New Password",
                newPassword,
                setNewPassword,
                showNew,
                setShowNew,
                "Enter a new password",
              )}

              {newPassword && !passwordValid && (
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  {passwordRequirements.map((req, index) => (
                    <div key={index} className="flex items-center gap-1 text-xs">
                      {req.met ? (
                        <Check className="size-3 text-green-500" />
                      ) : (
                        <X className="size-3 text-red-500" />
                      )}
                      <span
                        className={
                          req.met
                            ? "text-green-600 dark:text-green-400"
                            : "text-muted-foreground"
                        }
                      >
                        {req.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {renderPasswordField(
                "confirmPassword",
                "Confirm New Password",
                confirmPassword,
                setConfirmPassword,
                showConfirm,
                setShowConfirm,
                "Re-enter the new password",
              )}

              {confirmPassword && (
                <div className="flex items-center gap-1 text-xs">
                  {passwordsMatch ? (
                    <>
                      <Check className="size-3 text-green-500" />
                      <span className="text-green-600 dark:text-green-400">
                        Passwords match
                      </span>
                    </>
                  ) : (
                    <>
                      <X className="size-3 text-red-500" />
                      <span className="text-red-600 dark:text-red-400">
                        Passwords do not match
                      </span>
                    </>
                  )}
                </div>
              )}

              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:opacity-90"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="size-4 mr-2 animate-spin" />
                    Updating password...
                  </>
                ) : (
                  "Change Password"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
