import { useTheme } from "@/contexts/ThemeContext";

export const Logo = ({ className }: { className?: string }) => {
  const { actualTheme } = useTheme();
  return (
    <img
      src={`/voluntalia_thumbnail_${actualTheme}.png`}
      alt="VoluntALIA"
      className={className}
    />
  );
};
