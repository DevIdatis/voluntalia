import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Copy } from 'lucide-react';
import { SkillPicker } from '@/components/common/SkillPicker';
import { ROLES } from '@/config/permissions';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useCreateUser } from '@/hooks/user/useCreateUser';
import { useUpdateUser } from '@/hooks/user/useUpdateUser';
import { getApiErrorMessage } from '@/lib/apiError';
import { generatePassword } from '@/lib/password';
import { User } from '@/types/user';
import { msg, t, tText } from '@/i18n';

interface AddVolunteerModalProps {
  open: boolean;
  isEdit?: boolean;
  volunteer?: User | null;
  onOpenChange: (open: boolean) => void;
}

interface Credentials {
  name: string;
  email: string;
  password: string;
}

const ROLE_OPTIONS = [
  { value: ROLES.VOLUNTEER as string, label: msg("Volunteer") },
  { value: ROLES.COORDINATOR as string, label: msg("Coordinator") },
  { value: ROLES.LEGAL as string, label: msg("Legal") },
];

const emptyForm = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  country: '',
  city: '',
};

const AddVolunteerModal: React.FC<AddVolunteerModalProps> = ({
  open,
  isEdit,
  volunteer,
  onOpenChange,
}) => {
  const { toast } = useToast();
  const { user: currentUser } = useAuth();
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const [skills, setSkills] = useState<string[]>([]);
  const [formData, setFormData] = useState(emptyForm);
  const [role, setRole] = useState<string>(ROLES.VOLUNTEER);
  // La contraseña inicial solo existe aquí: la API guarda su hash.
  const [credentials, setCredentials] = useState<Credentials | null>(null);

  // Populate form when editing, or reset when adding new volunteer
  useEffect(() => {
    if (!open) return;
    setCredentials(null);

    if (isEdit && volunteer) {
      const [firstName, ...lastName] = volunteer.name.split(' ');
      setFormData({
        firstName,
        lastName: lastName.join(' '),
        email: volunteer.email,
        phone: volunteer.phone || '',
        country: volunteer.country,
        city: volunteer.city,
      });
      setSkills(volunteer.skills?.map((skill) => skill.id) ?? []);
      setRole(volunteer.role ?? ROLES.VOLUNTEER);
    } else {
      setFormData(emptyForm);
      setSkills([]);
      setRole(ROLES.VOLUNTEER);
    }
  }, [open, isEdit, volunteer]);

  const setField =
    (field: keyof typeof emptyForm) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setFormData((prev) => ({ ...prev, [field]: e.target.value }));

  // La API no deja cambiar el correo ni el rol de la propia cuenta
  const isOwnAccount = isEdit && volunteer?.id === currentUser?.id;
  const changesEmail =
    isEdit && formData.email.trim().toLowerCase() !== volunteer?.email.toLowerCase();
  const currentRole = isEdit ? volunteer?.role : ROLES.VOLUNTEER;
  const changesRole = role !== currentRole;
  // Un rol que la web no ofrece se conserva mientras no se elija otro
  const roleOptions = ROLE_OPTIONS.some((option) => option.value === currentRole)
    ? ROLE_OPTIONS
    : [...ROLE_OPTIONS, { value: currentRole ?? role, label: currentRole ?? role }];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const { firstName, lastName, email, phone, country, city } = formData;
    const name = `${firstName.trim()} ${lastName.trim()}`.trim();
    const data = { name, phone, country, city, skills };

    try {
      if (isEdit && volunteer) {
        await updateUser.mutateAsync({
          id: volunteer.id,
          data: { ...data, ...(changesEmail && { email }), ...(changesRole && { role }) },
        });
        toast({
          title: t("Volunteer Updated Successfully"),
          description: t("{name} has been updated.", { name: name }),
        });
        onOpenChange(false);
      } else {
        const password = generatePassword();
        const created = await createUser.mutateAsync({ ...data, email, password, role });
        setCredentials({ name: created.name, email: created.email, password });
      }
    } catch (error) {
      toast({
        title: t("Error"),
        description: getApiErrorMessage(
          error,
          isEdit
            ? t("Failed to update volunteer. Please try again.")
            : t("Failed to add volunteer. Please try again.")
        ),
        variant: 'destructive',
      });
    }
  };

  const copyPassword = async () => {
    try {
      await navigator.clipboard.writeText(credentials.password);
      toast({ title: t("Password copied") });
    } catch {
      toast({
        title: t("Could not copy the password"),
        description: t("Select it and copy it manually."),
        variant: 'destructive',
      });
    }
  };

  if (credentials) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className="max-w-md"
          // Un clic fuera perdería la contraseña, que no se vuelve a mostrar
          onInteractOutside={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>{t("Volunteer Added")}</DialogTitle>
            <DialogDescription>
              {t(
                "{name} can sign in with this initial password. Copy it now: it will not be shown again. They will choose their own when they first sign in.",
                { name: credentials.name }
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="created-email">{t("Email Address")}</Label>
              <Input id="created-email" value={credentials.email} readOnly />
            </div>
            <div className="space-y-2">
              <Label htmlFor="created-password">{t("Initial Password")}</Label>
              <div className="flex gap-2">
                <Input
                  id="created-password"
                  value={credentials.password}
                  className="font-mono"
                  readOnly
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={copyPassword}
                  aria-label={t("Copy password")}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => onOpenChange(false)}>{t("Done")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  const isSaving = createUser.isPending || updateUser.isPending;
  const submitText = isEdit ? t("Update Volunteer") : t("Add Volunteer");
  const savingText = isEdit ? t("Updating...") : t("Adding...");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? t("Edit Volunteer") : t("Add New Volunteer")}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? t("Update the volunteer information below.")
              : t("Add a new volunteer to the VoluntALIA community. Fill out their information below.")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Personal Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">{t("Personal Information")}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">{t("First Name *")}</Label>
                <Input
                  id="firstName"
                  value={formData.firstName}
                  onChange={setField('firstName')}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">{isEdit ? t("Last Name") : t("Last Name *")}</Label>
                <Input
                  id="lastName"
                  value={formData.lastName}
                  onChange={setField('lastName')}
                  required={!isEdit}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">{t("Email Address *")}</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={setField('email')}
                  required
                  disabled={isOwnAccount}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">{t("Phone Number *")}</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={setField('phone')}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="country">{t("Country *")}</Label>
                <Input
                  id="country"
                  value={formData.country}
                  onChange={setField('country')}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="city">{t("City *")}</Label>
                <Input
                  id="city"
                  value={formData.city}
                  onChange={setField('city')}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="role">{t("Role")}</Label>
                <Select value={role} onValueChange={setRole} disabled={isOwnAccount}>
                  <SelectTrigger id="role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {roleOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {tText(option.label)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {isOwnAccount && (
              <p className="text-sm text-muted-foreground">
                {t("Another coordinator has to change the email or role of your account.")}
              </p>
            )}
            {(changesEmail || changesRole) && (
              <p role="status" className="text-sm text-amber-700 dark:text-amber-400">
                {changesRole && role === ROLES.COORDINATOR &&
                  t("Coordinators can manage every volunteer, activity and resource.")}
                {changesRole && role === ROLES.LEGAL &&
                  t("Legal users can see every restricted document.")}{' '}
                {isEdit &&
                  (changesEmail
                    ? t("{name} will have to sign in again with the new email.", { name: volunteer?.name })
                    : t("{name} will have to sign in again.", { name: volunteer?.name }))}
              </p>
            )}
          </div>

          {/* Skills */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">{t("Skills & Interests")}</h3>
            <SkillPicker id="skillSearch" value={skills} onChange={setSkills} />
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("Cancel")}
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              className="bg-gradient-primary"
            >
              {isSaving ? savingText : submitText}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddVolunteerModal;
