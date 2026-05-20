import { useState, useEffect } from "react";
import {
  User,
  MapPin,
  Settings,
  Camera,
  Mail,
  Phone,
  Calendar,
  Edit2,
  Save,
  Loader2,
  LogOut,
  Globe,
  Trash2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../../../ui/card";
import { Button } from "../../../ui/button";
import { Input } from "../../../ui/input";
import { Label } from "../../../ui/label";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "../../../ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../../ui/tabs";
import { Badge } from "../../../ui/badge";
import { Separator } from "../../../ui/separator";
import { Textarea } from "../../../ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../ui/select";
import { toast } from "sonner";
import { useAuth } from "../../../../lib/auth-context";
import { getUploadUrl, uploadFile } from "../../../../lib/api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchMyAddresses, createAddress, deleteAddress, type AddressDto } from "../../../../lib/api/addresses";

interface ProfilePageProps {
  onNavigate: (page: string) => void;
  onLogout: () => void;
}

function SharedProfile({ onNavigate, onLogout }: ProfilePageProps) {
  const { user, updateUserProfile, logout, role } = useAuth();
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    username: "",
    phone: "",
    dateOfBirth: "",
    gender: "",
    bio: "",
    preferredLanguage: "",
  });

  useEffect(() => {
    if (user) {
      setFormData({
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        email: user.email || "",
        username: user.username || "",
        phone: user.phone || "",
        dateOfBirth: user.dateOfBirth || "",
        gender: user.gender || "",
        bio: user.bio || "",
        preferredLanguage: user.preferredLanguage || "",
      });
    }
  }, [user]);

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSaveProfile = async () => {
    setIsSaving(true);
    try {
      await updateUserProfile({
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone || undefined,
        dateOfBirth: formData.dateOfBirth || undefined,
        gender: formData.gender || undefined,
        bio: formData.bio || undefined,
        preferredLanguage: formData.preferredLanguage || undefined,
      });
      setIsEditingProfile(false);
      toast.success("Profile updated successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingAvatar(true);
    try {
      const url = await uploadFile(file);
      await updateUserProfile({ avatarUrl: url });
      toast.success("Avatar updated successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to upload avatar");
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleLogout = () => {
    logout();
    onLogout();
    toast.success("Logged out successfully");
  };

  const getRoleBadgeColor = () => {
    switch (role) {
      case "admin":
        return "bg-gradient-to-r from-purple-500 to-pink-600";
      case "seller":
        return "bg-gradient-to-r from-emerald-500 to-teal-600";
      default:
        return "bg-gradient-to-r from-blue-500 to-indigo-600";
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="size-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <div className="container py-8 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2 text-foreground">My Account</h1>
            <p className="text-muted-foreground">Manage your profile and preferences</p>
          </div>
          <Button variant="outline" onClick={handleLogout} className="gap-2">
            <LogOut className="size-4" />
            Logout
          </Button>
        </div>

        <div className="grid lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <Card className="rounded-xl shadow-sm border border-border/50">
              <CardContent className="p-6">
                <div className="flex flex-col items-center text-center mb-6">
                  <div className="relative mb-4">
                    {user.avatarUrl ? (
                      <img
                        src={getUploadUrl(user.avatarUrl)}
                        alt="Avatar"
                        className="size-24 rounded-full object-cover"
                      />
                    ) : (
                      <div className="size-24 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-2xl font-bold">
                        {formData.firstName.charAt(0)}
                        {formData.lastName.charAt(0)}
                      </div>
                    )}
                    <label htmlFor="avatar-upload" className="absolute bottom-0 right-0 cursor-pointer">
                      <div className="size-8 rounded-full bg-secondary flex items-center justify-center shadow-md hover:bg-secondary/80 transition-colors">
                        {isUploadingAvatar ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />}
                      </div>
                      <input
                        id="avatar-upload"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleAvatarUpload}
                        disabled={isUploadingAvatar}
                      />
                    </label>
                  </div>
                  <h3 className="text-lg font-semibold mb-1">
                    {formData.firstName} {formData.lastName}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-2">@{user.username}</p>
                  <Badge className={`${getRoleBadgeColor()} text-white capitalize`}>
                    {role.charAt(0).toUpperCase() + role.slice(1)}
                  </Badge>
                </div>

                <Separator className="my-4" />

                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="size-4 text-muted-foreground" />
                    <span className="truncate">{user.email}</span>
                  </div>
                  {user.phone && (
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="size-4 text-muted-foreground" />
                      <span>{user.phone}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="size-4 text-muted-foreground" />
                    <span>Joined {new Date(user.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>

                <Separator className="my-4" />

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Email Verified</span>
                    <Badge variant={user.emailVerified ? "default" : "secondary"}>
                      {user.emailVerified ? "Yes" : "No"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Status</span>
                    <Badge
                      className={user.status === "active" ? "bg-green-500 text-white" : ""}
                      variant={user.status === "active" ? "default" : "secondary"}
                    >
                      {user.status === "active" ? "Active" : user.status.charAt(0).toUpperCase() + user.status.slice(1)}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <Tabs defaultValue="profile" className="space-y-6">
              <TabsList className="flex w-full bg-card rounded-xl p-1 shadow-sm border border-border/50 mb-4 h-14">
                <TabsTrigger value="profile" className="flex-1 gap-2 h-full text-base">
                  <User className="size-4" />
                  <span>Profile</span>
                </TabsTrigger>
                <TabsTrigger value="addresses" className="flex-1 gap-2 h-full text-base">
                  <MapPin className="size-4" />
                  <span>Addresses</span>
                </TabsTrigger>
                <TabsTrigger value="settings" className="flex-1 gap-2 h-full text-base">
                  <Settings className="size-4" />
                  <span>Settings</span>
                </TabsTrigger>
              </TabsList>

              {/* Profile Tab */}
              <TabsContent value="profile">
                <Card className="rounded-xl shadow-sm border border-border/50">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-foreground">Personal Information</CardTitle>
                      {!isEditingProfile ? (
                        <Button variant="outline" onClick={() => setIsEditingProfile(true)}>
                          <Edit2 className="size-4 mr-2" />
                          Edit
                        </Button>
                      ) : (
                        <div className="flex gap-2">
                          <Button variant="outline" onClick={() => setIsEditingProfile(false)} disabled={isSaving}>
                            Cancel
                          </Button>
                          <Button onClick={handleSaveProfile} disabled={isSaving}>
                            {isSaving ? <Loader2 className="size-4 mr-2 animate-spin" /> : <Save className="size-4 mr-2" />}
                            Save
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="firstName">First Name</Label>
                        <Input
                          id="firstName"
                          value={formData.firstName}
                          onChange={(e) => handleChange("firstName", e.target.value)}
                          disabled={!isEditingProfile}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="lastName">Last Name</Label>
                        <Input
                          id="lastName"
                          value={formData.lastName}
                          onChange={(e) => handleChange("lastName", e.target.value)}
                          disabled={!isEditingProfile}
                        />
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-3 size-4 text-muted-foreground" />
                          <Input id="email" type="email" className="pl-10" value={formData.email} disabled />
                        </div>
                        <p className="text-xs text-muted-foreground">Email cannot be changed</p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="username">Username</Label>
                        <div className="relative">
                          <User className="absolute left-3 top-3 size-4 text-muted-foreground" />
                          <Input id="username" className="pl-10" value={formData.username} disabled />
                        </div>
                        <p className="text-xs text-muted-foreground">Username cannot be changed</p>
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="phone">Phone Number</Label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-3 size-4 text-muted-foreground" />
                          <Input
                            id="phone"
                            type="tel"
                            className="pl-10"
                            value={formData.phone}
                            onChange={(e) => handleChange("phone", e.target.value)}
                            disabled={!isEditingProfile}
                            placeholder="+1234567890"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="dob">Date of Birth</Label>
                        <div className="relative">
                          <Calendar className="absolute left-3 top-3 size-4 text-muted-foreground" />
                          <Input
                            id="dob"
                            type="date"
                            className="pl-10"
                            value={formData.dateOfBirth}
                            onChange={(e) => handleChange("dateOfBirth", e.target.value)}
                            disabled={!isEditingProfile}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="gender">Gender</Label>
                      <Select
                        value={formData.gender}
                        onValueChange={(value) => handleChange("gender", value)}
                        disabled={!isEditingProfile}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select gender" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                          <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="bio">Bio</Label>
                      <Textarea
                        id="bio"
                        placeholder="Tell us about yourself..."
                        value={formData.bio}
                        onChange={(e) => handleChange("bio", e.target.value)}
                        disabled={!isEditingProfile}
                        rows={3}
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Preferences Card */}
                <Card className="mt-6">
                  <CardHeader>
                    <CardTitle>Preferences</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="language">Language</Label>
                        <div className="relative">
                          <Globe className="absolute left-3 top-3 size-4 text-muted-foreground" />
                          <Select
                            value={formData.preferredLanguage}
                            onValueChange={(value) => handleChange("preferredLanguage", value)}
                            disabled={!isEditingProfile}
                          >
                            <SelectTrigger className="pl-10">
                              <SelectValue placeholder="Select language" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="en">English</SelectItem>
                              <SelectItem value="vi">Vietnamese</SelectItem>
                              <SelectItem value="zh">Chinese</SelectItem>
                              <SelectItem value="ja">Japanese</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Addresses Tab */}
              <TabsContent value="addresses">
                <AddressBook />
              </TabsContent>

              {/* Settings Tab */}
              <TabsContent value="settings">
                <div className="space-y-4">
                  <Card className="rounded-xl shadow-sm border border-border/50">
                    <CardHeader>
                      <CardTitle className="text-foreground">Privacy & Security</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">Change Password</p>
                          <p className="text-sm text-muted-foreground">Update your account password</p>
                        </div>
                        <Button variant="outline" onClick={() => onNavigate("change-password")}>Change</Button>
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">Two-Factor Authentication</p>
                          <p className="text-sm text-muted-foreground">Add an extra layer of security</p>
                        </div>
                        <Button variant="outline">Enable</Button>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="rounded-xl shadow-sm border border-border/50">
                    <CardHeader>
                      <CardTitle className="text-foreground">Notifications</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">Email Notifications</p>
                          <p className="text-sm text-muted-foreground">Receive updates about your account</p>
                        </div>
                        <Button variant="outline">Configure</Button>
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">Marketing Emails</p>
                          <p className="text-sm text-muted-foreground">Get updates on news and announcements</p>
                        </div>
                        <Button variant="outline">Configure</Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Address Book ─────────────────────────────────────────────────────────────

/** Red asterisk marking a required field. */
const Req = () => <span className="text-destructive ml-0.5">*</span>;

function AddressBook() {
  const queryClient = useQueryClient();
  const { data: addresses = [], isLoading } = useQuery<AddressDto[]>({
    queryKey: ["my-addresses"],
    queryFn: fetchMyAddresses,
  });

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    label: "Home",
    recipientName: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    stateProvince: "",
    postalCode: "",
    country: "Vietnam",
    isDefaultShipping: false,
  });

  const createMutation = useMutation({
    mutationFn: () => createAddress({ ...form, type: "house" }),
    onSuccess: () => {
      toast.success("Address added");
      queryClient.invalidateQueries({ queryKey: ["my-addresses"] });
      setShowForm(false);
      setForm({
        label: "Home", recipientName: "", phone: "",
        addressLine1: "", addressLine2: "", city: "",
        stateProvince: "", postalCode: "", country: "Vietnam",
        isDefaultShipping: false,
      });
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message ?? "Failed to add address"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteAddress(id),
    onSuccess: () => {
      toast.success("Address deleted");
      queryClient.invalidateQueries({ queryKey: ["my-addresses"] });
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message ?? "Failed to delete"),
  });

  // Validate required fields client-side so the user gets a clear message
  // instead of an opaque 400 Bad Request from the server.
  const handleSaveAddress = () => {
    const required: Array<[keyof typeof form, string]> = [
      ["label", "Label"],
      ["recipientName", "Recipient Name"],
      ["phone", "Phone"],
      ["addressLine1", "Address Line 1"],
      ["city", "City"],
      ["stateProvince", "Province"],
      ["postalCode", "Postal Code"],
      ["country", "Country"],
    ];
    const missing = required.filter(([key]) => !String(form[key] ?? "").trim());
    if (missing.length > 0) {
      toast.error(`Please fill in: ${missing.map(([, label]) => label).join(", ")}`);
      return;
    }
    createMutation.mutate();
  };

  return (
    <Card className="rounded-xl shadow-sm border border-border/50">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-foreground">Saved Addresses</CardTitle>
          <Button onClick={() => setShowForm((s) => !s)}>
            <MapPin className="size-4 mr-2" />
            {showForm ? "Cancel" : "Add New"}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {showForm && (
          <div className="rounded-md border p-4 space-y-3 bg-muted/30">
            <p className="text-xs text-muted-foreground">
              Fields marked <Req /> are required.
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label>Label<Req /></Label>
                <Input value={form.label} onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))} placeholder="Home / Office / …" />
              </div>
              <div>
                <Label>Recipient Name<Req /></Label>
                <Input value={form.recipientName} onChange={(e) => setForm((f) => ({ ...f, recipientName: e.target.value }))} />
              </div>
              <div>
                <Label>Phone<Req /></Label>
                <Input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
              </div>
              <div>
                <Label>Country<Req /></Label>
                <Input value={form.country} onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label>Address Line 1<Req /></Label>
              <Input value={form.addressLine1} onChange={(e) => setForm((f) => ({ ...f, addressLine1: e.target.value }))} />
            </div>
            <div>
              <Label>Address Line 2 (optional)</Label>
              <Input value={form.addressLine2} onChange={(e) => setForm((f) => ({ ...f, addressLine2: e.target.value }))} />
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <Label>City<Req /></Label>
                <Input value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} />
              </div>
              <div>
                <Label>Province<Req /></Label>
                <Input value={form.stateProvince} onChange={(e) => setForm((f) => ({ ...f, stateProvince: e.target.value }))} />
              </div>
              <div>
                <Label>Postal Code<Req /></Label>
                <Input value={form.postalCode} onChange={(e) => setForm((f) => ({ ...f, postalCode: e.target.value }))} />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isDefaultShipping}
                onChange={(e) => setForm((f) => ({ ...f, isDefaultShipping: e.target.checked }))}
              />
              Set as default shipping address
            </label>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setShowForm(false)} disabled={createMutation.isPending}>
                Cancel
              </Button>
              <Button onClick={handleSaveAddress} disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="size-4 mr-2 animate-spin" />}
                Save Address
              </Button>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="py-8 text-center"><Loader2 className="size-6 animate-spin mx-auto text-muted-foreground" /></div>
        ) : addresses.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <MapPin className="size-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No addresses saved</h3>
            <p className="text-muted-foreground mb-4">Add an address to keep your contact details handy.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {addresses.map((a) => (
              <div key={a.addressId} className="rounded-md border p-4 relative">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium">{a.label || "Address"}</span>
                  {a.isDefaultShipping && (
                    <Badge variant="outline" className="text-xs">Default</Badge>
                  )}
                </div>
                <p className="text-sm">{a.recipientName} · {a.phone}</p>
                <p className="text-sm text-muted-foreground">
                  {[a.addressLine1, a.addressLine2, a.city, a.stateProvince, a.country].filter(Boolean).join(", ")}
                </p>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute top-2 right-2 size-8 text-destructive hover:text-destructive"
                      disabled={deleteMutation.isPending}
                      aria-label="Delete address"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-64">
                    <p className="text-sm font-medium mb-1">Delete this address?</p>
                    <p className="text-xs text-muted-foreground mb-3">
                      "{a.label || "This address"}" will be removed permanently.
                    </p>
                    <div className="flex justify-end gap-2">
                      <PopoverClose asChild>
                        <Button variant="outline" size="sm">Cancel</Button>
                      </PopoverClose>
                      <PopoverClose asChild>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => deleteMutation.mutate(a.addressId)}
                        >
                          Delete
                        </Button>
                      </PopoverClose>
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export { SharedProfile as ProfilePage };
