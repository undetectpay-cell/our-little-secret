import { Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTheme } from "@/contexts/ThemeContext";

const themes = [
  { value: "peach", label: "Soft Peach", color: "hsl(15 85% 65%)" },
  { value: "lavender", label: "Sweet Lavender", color: "hsl(270 60% 70%)" },
  { value: "rose", label: "Blushing Rose", color: "hsl(340 80% 65%)" },
  { value: "mint", label: "Fresh Mint", color: "hsl(160 50% 60%)" },
];

export const ThemeSwitcher = () => {
  const { theme, setTheme } = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" className="gap-2">
          <Palette className="w-4 h-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {themes.map((t) => (
          <DropdownMenuItem
            key={t.value}
            onClick={() => setTheme(t.value as any)}
            className="gap-3"
          >
            <div
              className="w-4 h-4 rounded-full border border-border"
              style={{ backgroundColor: t.color }}
            />
            <span className={theme === t.value ? "font-semibold" : ""}>
              {t.label}
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
