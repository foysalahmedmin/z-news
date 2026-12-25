"use client";

import { Button } from "@/components/ui/Button";
import {
  Drawer,
  DrawerBackdrop,
  DrawerBody,
  DrawerCloseTrigger,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/Drawer";
import usePreference from "@/hooks/states/usePreference";
import { Settings as SettingsIcon } from "lucide-react";
import { useState } from "react";
import { SettingOption } from "./Options";

type SettingName = "theme" | "direction" | "sidebar";

const Settings = () => {
  const { preference } = usePreference();
  const [isOpen, setIsOpen] = useState(false);
  const settingOptions: SettingName[] = ["theme", "direction", "sidebar"];

  return (
    <>
      <Button
        onClick={() => setIsOpen(true)}
        shape="icon"
        size="none"
        variant="none"
        className="size-11"
        aria-label="Settings"
      >
        <SettingsIcon className="size-6" />
      </Button>

      <Drawer isOpen={isOpen} setIsOpen={setIsOpen} asPortal side="right">
        <DrawerBackdrop />
        <DrawerContent
          className="flex h-dvh w-80 max-w-[90vw] flex-col"
          side={preference.direction == "rtl" ? "left" : "right"}
        >
          <DrawerHeader className="h-16 border-b">
            <DrawerTitle>Settings</DrawerTitle>
            <DrawerCloseTrigger variant="none" className="-me-2.5 size-11" />
          </DrawerHeader>

          <DrawerBody className="flex-1 overflow-y-auto">
            {settingOptions.map((option) => (
              <SettingOption key={option} name={option} />
            ))}
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </>
  );
};

export default Settings;
