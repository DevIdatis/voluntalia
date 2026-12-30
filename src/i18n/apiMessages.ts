import { getLanguage } from ".";

/** Mensajes de error de la API, que responde siempre en inglés. */
const MESSAGES: Record<string, string> = {
  "Activity not found": "La actividad no existe",
  "Project not found": "El proyecto no existe o no participas en él",
  "Manager not found": "La persona responsable no existe, está desactivada o no puede tener proyectos",
  "A project with this name already exists": "Ya existe un proyecto con ese nombre",
  "The end date cannot be before the start date": "La fecha de fin no puede ser anterior a la de inicio",
  "Only a coordinator can change who is in charge of a project": "Solo coordinación puede cambiar a la persona responsable",
  "The activity already belongs to another project": "La actividad ya pertenece a otro proyecto",
  "Volunteer not found": "La persona no existe",
  "User not found": "El usuario no existe",
  "Skill not found": "La habilidad no existe",
  "Document not found": "El documento no existe",
  "Receiver not found": "El destinatario no existe o está desactivado",
  "Notification not found": "La notificación no existe",
  "Worklog entry not found": "La entrada de horas no existe",
  "Email already registered": "Ese correo ya está registrado",
  "Invalid credentials": "Correo o contraseña incorrectos",
  "The new password must be different from the current one": "La nueva contraseña debe ser distinta de la actual",
  "You can only upload restricted documents": "Solo puedes subir documentos reservados",
  "You can only delete restricted documents you uploaded": "Solo puedes borrar los documentos reservados que has subido",
  "A skill with this name already exists": "Ya existe una habilidad con ese nombre",
  "One or more skills do not exist": "Alguna de las habilidades no existe",
  "You cannot change the email or role of your own account": "No puedes cambiar el correo ni el rol de tu propia cuenta",
  "You cannot change the status of your own account": "No puedes activar ni desactivar tu propia cuenta",
  "You can only modify your own worklog entries": "Solo puedes modificar tus propias horas",
  "You can only delete your own worklog entries": "Solo puedes borrar tus propias horas",
  "You cannot modify an approved worklog entry": "No puedes modificar horas ya aprobadas",
  "You cannot delete an approved worklog entry": "No puedes borrar horas ya aprobadas",
  "Hours can only be logged for activities the person is assigned to":
    "Solo se pueden registrar horas en actividades asignadas a la persona",
  "Password reset by email is not available. Please contact your coordinator.":
    "No se puede restablecer la contraseña por correo. Contacta con tu coordinador.",
  "The current password is not correct": "La contraseña actual no es correcta",
  "This password reset link has already been used. Please request a new password reset.":
    "Este enlace ya se ha usado. Pide otro para restablecer la contraseña.",
  "This password reset link is invalid or has expired. Please request a new password reset.":
    "Este enlace no es válido o ha caducado. Pide otro para restablecer la contraseña.",
  "Reset token is required": "Falta el código para restablecer la contraseña",
  "No file or invalid type": "Falta el archivo o su tipo no está admitido",
  "The file content does not match its type": "El contenido del archivo no corresponde a su tipo",
  "The file could not be retrieved from storage.": "No se ha podido recuperar el archivo.",
  "File too large": "El archivo es demasiado grande",
  Unauthorized: "Tienes que iniciar sesión",
  "Invalid or expired token": "La sesión ha caducado",
  "You must change your initial password first": "Antes tienes que cambiar tu contraseña inicial",
  Forbidden: "No tienes permiso para hacer esto",
  "Not found": "No se ha encontrado",
  "Internal error": "Se ha producido un error en el servidor",
  "Duplicated entry": "Ya existe un registro igual",
  "A related record does not exist": "Un dato relacionado no existe",
  "Invalid value": "Hay un valor no válido",
  "Too many attempts. Please try again in 15 minutes.": "Demasiados intentos. Vuelve a probar en 15 minutos.",
  "title is required": "el título es obligatorio",
  "name is required": "el nombre es obligatorio",
  "country is required": "el país es obligatorio",
  "city is required": "la ciudad es obligatoria",
  "password is required": "la contraseña es obligatoria",
  "current_password is required": "la contraseña actual es obligatoria",
  "message is required": "el mensaje es obligatorio",
  "password must be at least 8 characters": "la contraseña debe tener al menos 8 caracteres",
  "password must be at most 128 characters": "la contraseña no puede pasar de 128 caracteres",
  "password must contain a lowercase letter": "la contraseña debe tener una minúscula",
  "password must contain an uppercase letter": "la contraseña debe tener una mayúscula",
  "password must contain a number": "la contraseña debe tener un número",
  "password must contain a special character": "la contraseña debe tener un carácter especial",
  "must be a valid email": "el correo no es válido",
  "must be a valid date (YYYY-MM-DD)": "la fecha no es válida",
  "tags are too long": "las etiquetas son demasiado largas",
  "cannot be in a future week": "no se admiten semanas futuras",
  "hours must be a number": "las horas deben ser un número",
  "hours must be greater than 0": "las horas deben ser más de 0",
  "a single entry cannot exceed 168 hours": "una entrada no puede pasar de 168 horas",
};

const PATTERNS: [RegExp, string][] = [
  [
    /^The limit is (\d+) hours per week: ([\d.]+) left in the week of (.+)$/,
    "El límite es de $1 horas por semana: quedan $2 en la semana del $3",
  ],
  [/^Unsupported file type: (.*)$/, "Tipo de archivo no admitido: $1"],
];

/** Los que no están en la lista se muestran como llegan. */
export const translateApiMessage = (message: string): string => {
  if (getLanguage() !== "es") return message;
  // Los errores de validación llegan como "campo: mensaje"
  const [, detail] = /^[\w.]+: (.+)$/.exec(message) ?? [];
  const known = MESSAGES[message] ?? (detail && MESSAGES[detail]);
  if (known) return known.charAt(0).toUpperCase() + known.slice(1);
  const pattern = PATTERNS.find(([expression]) => expression.test(message));
  return pattern ? message.replace(pattern[0], pattern[1]) : message;
};
