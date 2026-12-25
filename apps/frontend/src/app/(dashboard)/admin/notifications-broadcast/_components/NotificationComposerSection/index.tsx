"use client";

import FormField from "@/components/partials/admin/FormField";
import type { TSearchItem } from "@/components/partials/admin/SearchList";
import SearchList from "@/components/partials/admin/SearchList";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { FormControl, FormControlError } from "@/components/ui/FormControl";
import useUser from "@/hooks/states/useUser";
import useDebounce from "@/hooks/utils/useDebounce";
import { createNotification } from "@/services/admin-notification.service";
import { fetchUsers } from "@/services/admin-user.service";
import type { TRole } from "@/types/admin-user.type";
import type { ErrorResponse } from "@/types/response.type";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { Send, X } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";

const ROLES: [TRole, string][] = [
  ["user", "Users"],
  ["subscriber", "Subscribers"],
  ["contributor", "Contributors"],
  ["author", "Authors"],
  ["editor", "Editors"],
  ["admin", "Admins"],
  ["super-admin", "Super admins"],
];

type ComposerFormValues = {
  title: string;
  message: string;
  to: "roles" | "users";
  roles: TRole[];
};

const EMPTY: ComposerFormValues = {
  title: "",
  message: "",
  to: "roles",
  roles: [],
};

/** Sends a message to the notifications page of the people chosen here. */
const NotificationComposerSection: React.FC = () => {
  const queryClient = useQueryClient();
  const { user } = useUser();
  const [people, setPeople] = useState<TSearchItem[]>([]);
  const [search, setSearch] = useState("");
  const query = useDebounce(search.trim(), 300);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitted },
  } = useForm<ComposerFormValues>({ defaultValues: EMPTY });
  const [to, roles] = watch(["to", "roles"]);

  const { data: found, isFetching } = useQuery({
    queryKey: ["users", "options", query],
    queryFn: () =>
      fetchUsers({ page: 1, limit: 20, ...(query && { search: query }) }),
    enabled: to === "users",
    placeholderData: keepPreviousData,
  });

  const { mutate, isPending } = useMutation({
    mutationFn: ({ title, message }: ComposerFormValues) =>
      createNotification({
        title,
        message,
        type: "announcement",
        channels: ["web"],
        sender: user!.info!._id!,
        audience:
          to === "roles" ? { roles } : { user_ids: people.map((p) => p._id) },
      }),
    onSuccess: () => {
      toast.success("Message sent");
      queryClient.invalidateQueries({ queryKey: ["broadcasts"] });
      reset(EMPTY);
      setPeople([]);
      setSearch("");
    },
    onError: (error: AxiosError<ErrorResponse>) => {
      toast.error(
        error.response?.data?.message || "The message could not be sent",
      );
    },
  });

  const hasReader = to === "roles" ? roles.length > 0 : people.length > 0;

  const togglePerson = (person: TSearchItem) =>
    setPeople((chosen) =>
      chosen.some(({ _id }) => _id === person._id)
        ? chosen.filter(({ _id }) => _id !== person._id)
        : [...chosen, person],
    );

  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>New message</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={handleSubmit((values) => hasReader && mutate(values))}
          className="grid gap-4"
        >
          <FormField id="title" label="Title *" error={errors.title?.message}>
            <FormControl
              id="title"
              aria-invalid={!!errors.title}
              {...register("title", {
                required: "Give the message a title",
                minLength: { value: 2, message: "Use at least 2 characters" },
                maxLength: {
                  value: 100,
                  message: "Use at most 100 characters",
                },
              })}
            />
          </FormField>

          <FormField
            id="message"
            label="Message *"
            error={errors.message?.message}
          >
            <FormControl
              as="textarea"
              id="message"
              className="min-h-28"
              aria-invalid={!!errors.message}
              {...register("message", {
                required: "Write the message",
                maxLength: {
                  value: 500,
                  message: "Use at most 500 characters",
                },
              })}
            />
          </FormField>

          <fieldset className="min-w-0">
            <legend className="mb-1 text-sm font-medium">Send to *</legend>
            <div className="mb-2 flex flex-wrap gap-x-6">
              {(
                [
                  ["roles", "Everyone with a role"],
                  ["users", "Chosen people"],
                ] as const
              ).map(([value, label]) => (
                <label
                  key={value}
                  className="flex min-h-11 cursor-pointer items-center gap-2 text-sm md:min-h-9"
                >
                  <input
                    type="radio"
                    value={value}
                    className="accent-accent size-5"
                    {...register("to")}
                  />
                  {label}
                </label>
              ))}
            </div>

            {to === "roles" ? (
              <div className="flex flex-wrap gap-2">
                {ROLES.map(([role, label]) => (
                  <label
                    key={role}
                    className="has-checked:border-accent has-focus-visible:ring-accent flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm has-focus-visible:ring-2 md:min-h-10"
                  >
                    <input
                      type="checkbox"
                      value={role}
                      className="accent-accent size-5 outline-none"
                      {...register("roles")}
                    />
                    {label}
                  </label>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {people.length > 0 && (
                  <ul className="flex flex-wrap gap-2" aria-label="Chosen">
                    {people.map((person) => (
                      <li
                        key={person._id}
                        className="bg-muted flex items-center rounded-md ps-3 text-sm"
                      >
                        {person.title}
                        <button
                          type="button"
                          className="flex size-11 items-center justify-center md:size-9"
                          onClick={() => togglePerson(person)}
                          aria-label={`Remove ${person.title}`}
                        >
                          <X className="size-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <label htmlFor="people" className="sr-only">
                  Search people
                </label>
                <SearchList
                  id="people"
                  placeholder="Search by name or email"
                  search={search}
                  onSearch={setSearch}
                  items={(found?.data || []).map(({ _id, name, email }) => ({
                    _id,
                    title: name,
                    note: email,
                  }))}
                  isLoading={isFetching}
                  selected={people.map(({ _id }) => _id)}
                  onToggle={togglePerson}
                  isMultiple
                />
              </div>
            )}
            {isSubmitted && !hasReader && (
              <FormControlError>
                {to === "roles"
                  ? "Choose at least one role"
                  : "Choose at least one person"}
              </FormControlError>
            )}
          </fieldset>

          <div className="flex justify-end border-t pt-4">
            <Button
              type="submit"
              className="h-11 max-md:w-full md:h-10"
              isLoading={isPending}
              disabled={!user?.info?._id}
            >
              <Send className="size-4" />
              {isPending ? "Sending…" : "Send message"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default NotificationComposerSection;
