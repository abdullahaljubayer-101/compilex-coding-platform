import { languageNames } from "@compilex/shared";
import { useId } from "react";
import type { CodeLanguage } from "./CodeEditor";

interface LanguageFieldProps {
  languages: readonly CodeLanguage[];
  value: CodeLanguage;
  onChange: (language: CodeLanguage) => void;
}

export function LanguageField({ languages, value, onChange }: LanguageFieldProps) {
  const id = useId();
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium">
        Language
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as CodeLanguage)}
        className="h-10 w-40 rounded-md border border-compilex-gray-light bg-compilex-dark px-3 text-base focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden md:text-sm"
      >
        {languages.map((language) => (
          <option key={language} value={language}>
            {languageNames[language]}
          </option>
        ))}
      </select>
    </div>
  );
}
