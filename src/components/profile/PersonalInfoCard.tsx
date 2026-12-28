import { useState } from "react";
import { Edit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useUpdateProfile } from "@/hooks/user/useUpdateProfile";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatPhoneNumber } from "@/lib/utils";
import { User } from "@/types/user";

const toForm = (user: User) => ({
  name: user.name,
  phone: user.phone ?? "",
  country: user.country,
  city: user.city,
});

export const PersonalInfoCard = ({ user }: { user: User }) => {
  const { toast } = useToast();
  const updateProfile = useUpdateProfile();
  const [form, setForm] = useState<ReturnType<typeof toForm> | null>(null);
  const isEditing = form !== null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfile.mutateAsync(form);
      setForm(null);
      toast({ title: "Profile updated" });
    } catch (error) {
      toast({
        title: "Error",
        description: getApiErrorMessage(error, "Failed to update your profile. Please try again."),
        variant: "destructive",
      });
    }
  };

  const field = (key: keyof ReturnType<typeof toForm>, savedValue: string) => ({
    id: key,
    value: isEditing ? form[key] : savedValue,
    readOnly: !isEditing,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value }),
  });

  return (
    <Card className="shadow-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Personal Information</CardTitle>
            <CardDescription>Update your personal details</CardDescription>
          </div>
          {!isEditing && (
            <Button variant="outline" size="sm" onClick={() => setForm(toForm(user))}>
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input {...field("name", user.name)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" value={user.email} readOnly disabled={isEditing} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input {...field("phone", formatPhoneNumber(user.phone))} type="tel" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="country">Country</Label>
              <Input {...field("country", user.country)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="city">City</Label>
              <Input {...field("city", user.city)} required />
            </div>
          </div>
          {isEditing && (
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setForm(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateProfile.isPending}>
                {updateProfile.isPending ? "Saving..." : "Save"}
              </Button>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
};
