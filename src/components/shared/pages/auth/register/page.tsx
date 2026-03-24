import { useState } from "react";
import { Mail, Lock, User, Phone, Loader2, Eye, EyeOff, Check, X, Store, Shield, ShoppingBag } from "lucide-react";
import { Button } from "../../../../ui/button";
import { Input } from "../../../../ui/input";
import { Label } from "../../../../ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../../../../ui/card";
import { Checkbox } from "../../../../ui/checkbox";
import { useAuth } from "../../../../../context";
import { toast } from "sonner";

type UserRole = "buyer" | "seller" | "admin";

const roleConfig = {
  buyer: {
    icon: ShoppingBag,
    title: "Create Account",
    description: "Join us and start shopping today",
    color: "from-blue-500 to-blue-600",
  },
  seller: {
    icon: Store,
    title: "Become a Seller",
    description: "Start selling products on our platform",
    color: "from-blue-500 to-blue-600",
  },
  admin: {
    icon: Shield,
    title: "Admin Registration",
    description: "Register as a platform administrator",
    color: "from-blue-500 to-blue-600",
  },
};

interface RegisterPageProps {
  onSwitchToLogin: () => void;
  onRegisterSuccess: () => void;
}

export function RegisterPage({ onSwitchToLogin, onRegisterSuccess }: RegisterPageProps) {
  const { register } = useAuth();
  const [selectedRole, setSelectedRole] = useState<UserRole>("buyer");
  const [formData, setFormData] = useState({
    email: "",
    username: "",
    password: "",
    confirmPassword: "",
    firstName: "",
    lastName: "",
    phone: "",
    acceptTerms: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const usernameRequirements = [
    { label: "At least 3 characters", met: formData.username.length >= 3 },
    { label: "Maximum 50 characters", met: formData.username.length <= 50 },
    { label: "Only letters, numbers, underscores", met: /^[a-zA-Z0-9_]*$/.test(formData.username) },
    { label: "No restricted words (root, system, support)", met: !/(root|system|support)/i.test(formData.username) },
  ];

  const passwordRequirements = [
    { label: "At least 8 characters", met: formData.password.length >= 8 },
    { label: "One uppercase letter", met: /[A-Z]/.test(formData.password) },
    { label: "One lowercase letter", met: /[a-z]/.test(formData.password) },
    { label: "One number", met: /\d/.test(formData.password) },
    { label: "One special character (@$!%*?&)", met: /[@$!%*?&]/.test(formData.password) },
  ];

  const passwordsMatch = formData.password === formData.confirmPassword && formData.confirmPassword.length > 0;
  const usernameValid = usernameRequirements.every(req => req.met);

  const handleChange = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validate username
    if (!usernameValid) {
      setError("Please fix username requirements");
      return;
    }

    // Validate passwords match
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    // Validate terms accepted
    if (!formData.acceptTerms) {
      setError("You must accept the terms and conditions");
      return;
    }

    setIsLoading(true);

    try {
      await register({
        email: formData.email,
        username: formData.username,
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone || undefined,
        acceptTerms: formData.acceptTerms,
        role: selectedRole,
      });
      toast.success(`Registration successful! You are now registered as a ${selectedRole}.`);
      onRegisterSuccess();
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || "Registration failed. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const config = roleConfig[selectedRole];
  const Icon = config.icon;

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-gradient-to-br dark:from-slate-900 dark:to-slate-800 p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-3xl flex flex-col lg:flex-row gap-6 lg:gap-0">
        {/* Image Panel - Hidden on mobile, visible on lg screens */}
        <div className="hidden lg:flex lg:w-1/2 relative rounded-l-2xl overflow-hidden">
          <div className={`absolute inset-0 bg-gradient-to-br ${config.color} opacity-90`} />
          <img
            src="https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800&q=80"
            alt="Register"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-8">
            <Icon className="size-16 mb-6 drop-shadow-lg" />
            <h2 className="text-3xl font-bold text-center mb-4 drop-shadow-lg">{config.title}</h2>
            <p className="text-center text-white/90 max-w-xs drop-shadow">{config.description}</p>
          </div>
        </div>
        
        <Card className="w-full lg:w-1/2 shadow-xl lg:rounded-l-none max-h-[90vh] overflow-y-auto">
          <CardHeader className="space-y-1 text-center pb-2">
            <div className="flex justify-center mb-3">
              <div className="bg-blue-500 rounded-full p-3 shadow-lg">
                <Icon className="size-6 text-white" />
              </div>
            </div>
            <CardTitle className="text-xl">{config.title}</CardTitle>
            <CardDescription className="text-sm">{config.description}</CardDescription>
          </CardHeader>

          <CardContent className="space-y-3 pt-2">
            {/* Role Selector */}
            <div className="flex gap-2 p-1 bg-muted rounded-lg">
              {(Object.keys(roleConfig) as UserRole[]).map((role) => {
                const RoleIcon = roleConfig[role].icon;
                return (
                  <Button
                    key={role}
                    type="button"
                    variant={selectedRole === role ? "default" : "ghost"}
                    size="sm"
                    className={`flex-1 gap-2 ${selectedRole === role ? `bg-gradient-to-r ${roleConfig[role].color}` : ""}`}
                    onClick={() => setSelectedRole(role)}
                    disabled={isLoading}
                  >
                    <RoleIcon className="size-4" />
                    <span className="hidden sm:inline">{role.charAt(0).toUpperCase() + role.slice(1)}</span>
                  </Button>
                );
              })}
            </div>

            {error && (
              <div className="p-3 text-sm text-red-600 bg-red-50 dark:bg-red-900/20 dark:text-red-400 rounded-lg">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              {/* Name Fields */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    placeholder="John"
                    value={formData.firstName}
                    onChange={(e) => handleChange("firstName", e.target.value)}
                    required
                    disabled={isLoading}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input
                    id="lastName"
                    placeholder="Doe"
                    value={formData.lastName}
                    onChange={(e) => handleChange("lastName", e.target.value)}
                    required
                    disabled={isLoading}
                  />
                </div>
              </div>

              {/* Username and Email Row */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="username">Username</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      id="username"
                      placeholder="john_doe123"
                      className="pl-10"
                      value={formData.username}
                      onChange={(e) => handleChange("username", e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
                      required
                      disabled={isLoading}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="john@example.com"
                      className="pl-10"
                      value={formData.email}
                      onChange={(e) => handleChange("email", e.target.value)}
                      required
                      disabled={isLoading}
                    />
                  </div>
                </div>
              </div>

              {/* Username Requirements - Compact */}
              {formData.username && !usernameValid && (
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  {usernameRequirements.map((req, index) => (
                    <div key={index} className="flex items-center gap-1 text-xs">
                      {req.met ? (
                        <Check className="size-3 text-green-500" />
                      ) : (
                        <X className="size-3 text-red-500" />
                      )}
                      <span className={req.met ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}>
                        {req.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Phone (Optional) */}
              <div className="space-y-1">
                <Label htmlFor="phone">Phone (Optional)</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="0899019968"
                    className="pl-10"
                    value={formData.phone}
                    onChange={(e) => handleChange("phone", e.target.value)}
                    disabled={isLoading}
                    maxLength={20}
                  />
                </div>
              </div>

              {/* Password Row */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="password">Password</Label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Password"
                        className="pl-10"
                        value={formData.password}
                        onChange={(e) => handleChange("password", e.target.value)}
                        required
                        disabled={isLoading}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="shrink-0 text-muted-foreground hover:text-foreground"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </Button>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="confirmPassword">Confirm Password</Label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
                      <Input
                        id="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Confirm"
                        className="pl-10"
                        value={formData.confirmPassword}
                        onChange={(e) => handleChange("confirmPassword", e.target.value)}
                        required
                        disabled={isLoading}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="shrink-0 text-muted-foreground hover:text-foreground"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </Button>
                  </div>
                </div>
              </div>

              {/* Password Requirements - Compact */}
              {formData.password && !passwordRequirements.every(req => req.met) && (
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  {passwordRequirements.map((req, index) => (
                    <div key={index} className="flex items-center gap-1 text-xs">
                      {req.met ? (
                        <Check className="size-3 text-green-500" />
                      ) : (
                        <X className="size-3 text-red-500" />
                      )}
                      <span className={req.met ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}>
                        {req.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Password Match Indicator */}
              {formData.confirmPassword && (
                <div className="flex items-center gap-1 text-xs">
                  {passwordsMatch ? (
                    <>
                      <Check className="size-3 text-green-500" />
                      <span className="text-green-600 dark:text-green-400">Passwords match</span>
                    </>
                  ) : (
                    <>
                      <X className="size-3 text-red-500" />
                      <span className="text-red-600 dark:text-red-400">Passwords do not match</span>
                    </>
                  )}
                </div>
              )}

              {/* Terms */}
              <div className="flex items-start space-x-2">
                <Checkbox
                  id="terms"
                  checked={formData.acceptTerms}
                  onCheckedChange={(checked) => handleChange("acceptTerms", checked as boolean)}
                  disabled={isLoading}
                />
                <Label htmlFor="terms" className="text-xs leading-relaxed cursor-pointer">
                  I agree to the{" "}
                  <a href="#" className="text-primary hover:underline">
                    Terms of Service
                  </a>{" "}
                  and{" "}
                  <a href="#" className="text-primary hover:underline">
                    Privacy Policy
                  </a>
                </Label>
              </div>

              <Button
                type="submit"
                className={`w-full bg-gradient-to-r ${config.color} hover:opacity-90`}
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="size-4 mr-2 animate-spin" />
                    Creating account...
                  </>
                ) : (
                  "Create Account"
                )}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="flex justify-center pt-2">
            <p className="text-sm text-muted-foreground">
              Already have an account?{" "}
              <Button variant="link" className="px-1" onClick={onSwitchToLogin}>
                Sign in
              </Button>
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
