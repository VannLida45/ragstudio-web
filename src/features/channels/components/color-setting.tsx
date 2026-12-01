"use client";

import {
  ColorArea,
  ColorField,
  ColorPicker,
  ColorSlider,
  ColorSwatch,
  Label,
} from "@heroui/react";
import { useTranslations } from "@/i18n/client";
import { labelStyles } from "../styles";

/**
 * Swatch + hex value. Clicking it opens HeroUI's color picker: a color area,
 * a hue slider and a hex field. `value` is always "#rrggbb" in lower case.
 */
export function ColorSetting({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}) {
  const t = useTranslations("channels.color");
  return (
    <div>
      <p className={labelStyles}>{label}</p>
      <ColorPicker
        value={value}
        onChange={(color) => onChange(color.toString("hex").toLowerCase())}
      >
        <ColorPicker.Trigger
          aria-label={t("trigger", { label, value })}
          className="rounded-small flex items-center gap-3 bg-transparent p-0"
        >
          <span className="rounded-small border-line bg-card border p-1">
            <ColorSwatch className="rounded-xs h-6 w-9" />
          </span>
          <span className="text-c1 text-ink-body font-mono">{value}</span>
        </ColorPicker.Trigger>

        <ColorPicker.Popover className="rounded-small border-line bg-card shadow-elevated flex w-64 flex-col gap-3 border p-3">
          <ColorArea
            aria-label={t("shade", { label })}
            colorSpace="hsb"
            xChannel="saturation"
            yChannel="brightness"
            className="rounded-xs h-40 w-full"
          >
            <ColorArea.Thumb />
          </ColorArea>
          <ColorSlider aria-label={t("hue", { label })} channel="hue" colorSpace="hsb">
            <ColorSlider.Track className="rounded-pill h-3">
              <ColorSlider.Thumb />
            </ColorSlider.Track>
          </ColorSlider>
          <ColorField aria-label={t("hexValue", { label })}>
            <Label className="sr-only">{t("hex")}</Label>
            <ColorField.Group className="rounded-small border-line bg-card h-10 border shadow-none ring-0">
              <ColorField.Input className="text-c1 text-ink px-3 font-mono" />
            </ColorField.Group>
          </ColorField>
        </ColorPicker.Popover>
      </ColorPicker>
    </div>
  );
}
