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
import { cn } from "@/lib/utils";
import { Settings as SettingsIcon } from "lucide-react";
import { useState } from "react";
import { SettingOption } from "./Options";

type SettingName = "theme" | "direction" | "sidebar";

const Settings = () => {
  const { preference } = usePreference();
  const [isOpen, setIsOpen] = useState(false);
  const settingOptions: SettingName[] = ["theme", "direction", "sidebar"];

  return (
    <div className={cn("fixed end-0 bottom-6 z-50")}>
      <div className="group/button-container inline-block">
        <Button
          onClick={() => setIsOpen(true)}
          shape="icon"
          className="group/button -me-6 size-12 rounded-full group-hover/button-container:me-6"
        >
          <SettingsIcon className="group-hover/button:animate-spin" />
        </Button>
      </div>

      <Drawer isOpen={isOpen} setIsOpen={setIsOpen} asPortal side="right">
        <DrawerBackdrop />
        <DrawerContent
          className="flex h-screen w-80 max-w-[90vw] flex-col"
          side={preference.direction == "rtl" ? "left" : "right"}
        >
          <DrawerHeader className="h-16 border-b">
            <DrawerTitle className="uppercase">Settings</DrawerTitle>
            <DrawerCloseTrigger className="size-8 rounded-full" />
          </DrawerHeader>

          <DrawerBody className="flex-1 overflow-y-auto">
            <div className="bg-muted text-muted-foreground mb-4 flex flex-wrap items-center gap-2 rounded p-4 text-left text-sm">
              <div className="flex items-center gap-1">
                <span className="capitalize">Theme:</span>
                <strong className="capitalize">{preference.theme};</strong>
              </div>
              <div className="flex items-center gap-1">
                <span className="capitalize">Direction:</span>
                <strong className="uppercase">{preference.direction};</strong>
              </div>
              <div className="flex items-center gap-1">
                <span className="capitalize">Sidebar:</span>
                <strong className="capitalize">{preference.sidebar};</strong>
              </div>
            </div>

            <div className="space-y-4">
              {settingOptions.map((option) => (
                <SettingOption key={option} name={option} />
              ))}
            </div>
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </div>
  );
};

export default Settings;
