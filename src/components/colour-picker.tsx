import { useEffect, useState } from "react";
import type { ChangeEvent, ReactElement } from "react";

interface ColourPickerProps {
  onChange: (hex: string) => void;
  value: string;
}

const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

const ColourPicker = ({ onChange, value }: ColourPickerProps): ReactElement => {
  const [textValue, setTextValue] = useState(value);

  useEffect(() => {
    setTextValue(value);
  }, [value]);

  const handleSwatchChange = (event: ChangeEvent<HTMLInputElement>): void => {
    onChange(event.target.value);
  };

  const handleTextChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const raw = event.target.value;

    setTextValue(raw);

    if (HEX_PATTERN.test(raw)) {
      onChange(raw);
    }
  };

  return (
    <div className="colour-picker">
      <label className="colour-picker__label" htmlFor="colour-swatch">
        Colour
      </label>
      <input
        className="colour-picker__swatch"
        id="colour-swatch"
        onChange={handleSwatchChange}
        type="color"
        value={value}
      />
      <input
        aria-label="Hex colour value"
        className="colour-picker__hex"
        maxLength={7}
        onChange={handleTextChange}
        spellCheck={false}
        type="text"
        value={textValue}
      />
    </div>
  );
};

export { ColourPicker };
export type { ColourPickerProps };
