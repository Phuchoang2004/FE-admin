import { useState, useEffect } from "react";
import {
  User,
  MapPin,
  CreditCard,
  Package,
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
  Clock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../../../ui/card";
import { Button } from "../../../ui/button";
import { Input } from "../../../ui/input";
import { Label } from "../../../ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../../ui/tabs";
import { Badge } from "../../../ui/badge";
import { Separator } from "../../../ui/separator";
import { Textarea } from "../../../ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../ui/select";
import { toast } from "sonner";
import { useAuth } from "../../../../lib/auth-context";
import { getUploadUrl, uploadFile } from "../../../../lib/api";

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
    preferredCurrency: "",
    timezone: "",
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
        preferredCurrency: user.preferredCurrency || "",
        timezone: user.timezone || "",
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
        preferredCurrency: formData.preferredCurrency || undefined,
        timezone: formData.timezone || undefined,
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
              <TabsList className="grid w-full grid-cols-4 bg-card rounded-xl p-1 shadow-sm border border-border/50 min-w-[320px] md:min-w-[480px] mx-auto mb-4 h-14">
                <TabsTrigger value="profile" className="gap-2 h-full text-base">
                  <User className="size-4" />
                  <span className="hidden sm:inline">Profile</span>
                </TabsTrigger>
                <TabsTrigger value="orders" className="gap-2 h-full text-base">
                  <Package className="size-4" />
                  <span className="hidden sm:inline">Orders</span>
                </TabsTrigger>
                <TabsTrigger value="addresses" className="gap-2 h-full text-base">
                  <MapPin className="size-4" />
                  <span className="hidden sm:inline">Addresses</span>
                </TabsTrigger>
                <TabsTrigger value="settings" className="gap-2 h-full text-base">
                  <Settings className="size-4" />
                  <span className="hidden sm:inline">Settings</span>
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
                    <div className="grid md:grid-cols-3 gap-4">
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
                      <div className="space-y-2">
                        <Label htmlFor="currency">Currency</Label>
                        <div className="relative">
                          <CreditCard className="absolute left-3 top-3 size-4 text-muted-foreground" />
                          <Select
                            value={formData.preferredCurrency}
                            onValueChange={(value) => handleChange("preferredCurrency", value)}
                            disabled={!isEditingProfile}
                          >
                            <SelectTrigger className="pl-10">
                              <SelectValue placeholder="Select currency" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="USD">USD ($)</SelectItem>
                              <SelectItem value="VND">VND (₫)</SelectItem>
                              <SelectItem value="EUR">EUR (€)</SelectItem>
                              <SelectItem value="GBP">GBP (£)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="timezone">Timezone</Label>
                        <div className="relative">
                          <Clock className="absolute left-3 top-3 size-4 text-muted-foreground" />
                          <Select
                            value={formData.timezone}
                            onValueChange={(value) => handleChange("timezone", value)}
                            disabled={!isEditingProfile}
                          >
                            <SelectTrigger className="pl-10">
                              <SelectValue placeholder="Select timezone" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Asia/Ho_Chi_Minh">Vietnam (GMT+7)</SelectItem>
                              <SelectItem value="America/New_York">Eastern (GMT-5)</SelectItem>
                              <SelectItem value="America/Los_Angeles">Pacific (GMT-8)</SelectItem>
                              <SelectItem value="Europe/London">London (GMT+0)</SelectItem>
                              <SelectItem value="Asia/Tokyo">Tokyo (GMT+9)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Orders Tab */}
              <TabsContent value="orders">
                <Card className="rounded-xl shadow-sm border border-border/50">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-foreground">Recent Orders</CardTitle>
                      <Button variant="outline" onClick={() => onNavigate("orders")}>
                        View All Orders
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <Package className="size-12 text-muted-foreground mb-4" />
                      <h3 className="text-lg font-medium mb-2">No orders yet</h3>
                      <p className="text-muted-foreground mb-4">When you make a purchase, your orders will appear here.</p>
                      <Button onClick={() => onNavigate("products")}>Start Shopping</Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Addresses Tab */}
              <TabsContent value="addresses">
                <Card className="rounded-xl shadow-sm border border-border/50">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-foreground">Saved Addresses</CardTitle>
                      <Button>
                        <MapPin className="size-4 mr-2" />
                        Add New
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <MapPin className="size-12 text-muted-foreground mb-4" />
                      <h3 className="text-lg font-medium mb-2">No addresses saved</h3>
                      <p className="text-muted-foreground mb-4">Add an address for faster checkout.</p>
                      <Button variant="outline">Add Address</Button>
                    </div>
                  </CardContent>
                </Card>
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
                        <Button variant="outline">Change</Button>
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">Two-Factor Authentication</p>
                          <p className="text-sm text-muted-foreground">Add an extra layer of security</p>
                        </div>
                        <Button variant="outline">Enable</Button>
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">Delete Account</p>
                          <p className="text-sm text-muted-foreground">Permanently delete your account and all data</p>
                        </div>
                        <Button variant="destructive">Delete</Button>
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
                          <p className="text-sm text-muted-foreground">Receive updates about your orders</p>
                        </div>
                        <Button variant="outline">Configure</Button>
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">Marketing Emails</p>
                          <p className="text-sm text-muted-foreground">Get updates on sales and new arrivals</p>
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

export { SharedProfile as ProfilePage };
