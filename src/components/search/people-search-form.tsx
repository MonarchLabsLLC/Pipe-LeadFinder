"use client"

import { useFeatureCopy as useControlLocale } from "@/lib/localization/account-provider";
import { useFeatureCopy } from "@/lib/localization/account-provider";
import { useEffect, useState } from "react"
import { useForm, Controller, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { ChevronDown, ArrowRight, Lightbulb } from "lucide-react"

import { peopleSearchSchema, type PeopleSearchInput } from "@/lib/validators/search"
import { SearchType } from "@/generated/prisma/enums"
import { ListSelector } from "@/components/search/list-selector"
import { SearchCostEstimate } from "@/components/search/search-cost-estimate"
import { AUTO_LIST_ID, buildAutoListName } from "@/lib/search-summary"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { LocationAutocomplete } from "@/components/ui/location-autocomplete"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"

// ─── Select option constants ───────────────────────────────

const RESULTS_LIMIT_OPTIONS = [
  { value: "10", label: "10" },
  { value: "25", label: "25" },
  { value: "50", label: "50" },
  { value: "100", label: "100" },
]

const MANAGEMENT_LEVEL_OPTIONS = [
  { value: "entry", label: "Entry Level" },
  { value: "senior", label: "Senior" },
  { value: "manager", label: "Manager" },
  { value: "director", label: "Director" },
  { value: "vp", label: "VP" },
  { value: "c-level", label: "C-Level" },
  { value: "owner", label: "Owner / Partner" },
]

const CHANGED_JOBS_OPTIONS = [
  { value: "90", label: "Last 90 days" },
]

const YEARS_EXPERIENCE_OPTIONS = [
  { value: "0-1", label: "0-1 years" },
  { value: "1-3", label: "1-3 years" },
  { value: "3-5", label: "3-5 years" },
  { value: "5-10", label: "5-10 years" },
  { value: "10+", label: "10+ years" },
]

const EMPLOYEE_COUNT_OPTIONS = [
  { value: "1-10", label: "1-10" },
  { value: "11-50", label: "11-50" },
  { value: "51-200", label: "51-200" },
  { value: "201-500", label: "201-500" },
  { value: "501-1000", label: "501-1,000" },
  { value: "1001-5000", label: "1,001-5,000" },
  { value: "5001-10000", label: "5,001-10,000" },
  { value: "10001+", label: "10,001+" },
]

const ADVANCED_FIELDS = [
  "jobTitle",
  "department",
  "managementLevel",
  "changedJobsWithin",
  "skills",
  "yearsOfExperience",
  "companyNameOrDomain",
  "employeeCount",
  "industry",
  "school",
] as const

function hasAdvancedValues(values?: Partial<PeopleSearchInput>) {
  return ADVANCED_FIELDS.some((field) => Boolean(values?.[field]))
}

// ─── Helper components ─────────────────────────────────────

function FormField({
  label,
  children,
  error,
}: {
  label: string
  children: React.ReactNode
  error?: string
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium text-foreground">{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}

function SelectField({
  placeholder,
  options,
  value,
  onValueChange,
}: {
  placeholder: string
  options: { value: string; label: string }[]
  value: string | undefined
  onValueChange: (value: string) => void
}) {
  const regionalText = useFeatureCopy("search")
  return (
    <Select value={value || ""} onValueChange={onValueChange}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {regionalText(option.label)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

// ─── Main component ────────────────────────────────────────

interface PeopleSearchFormProps {
  onSubmit: (data: PeopleSearchInput & { listId?: string }) => void
  onCancel: () => void
  isLoading?: boolean
  /** Pre-fills the form (an example chip or "Describe who you want"). */
  initialValues?: Partial<PeopleSearchInput>
}

export function PeopleSearchForm({ onSubmit, onCancel, isLoading, initialValues }: PeopleSearchFormProps) {
  const controlText = useControlLocale("interface-controls");
  const regionalText = useFeatureCopy("search");
  const [advancedOpen, setAdvancedOpen] = useState(() => hasAdvancedValues(initialValues))
  // Open the advanced filters when new pre-filled values use them.
  const [seenInitialValues, setSeenInitialValues] = useState(initialValues)
  if (seenInitialValues !== initialValues) {
    setSeenInitialValues(initialValues)
    if (hasAdvancedValues(initialValues)) setAdvancedOpen(true)
  }

  const defaults: Partial<PeopleSearchInput> = {
    description: "",
    location: "",
    resultsLimit: 10,
    listId: AUTO_LIST_ID,
  }
  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors },
  } = useForm<PeopleSearchInput>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(peopleSearchSchema) as any,
    defaultValues: { ...defaults, ...initialValues },
  })
  const values = useWatch({ control })
  const listId = values.listId
  const autoName = buildAutoListName(SearchType.PEOPLE, values)

  // A new example or AI suggestion replaces what is in the form.
  useEffect(() => {
    if (initialValues) reset({ ...defaults, ...initialValues })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialValues, reset])

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div className="rounded-xl border bg-card p-4 shadow-sm sm:p-6">

        {/* ── Search Criteria Section ─────────────────── */}
        <div className="pb-6">
          <h3 className="text-base font-semibold">{regionalText("Search Criteria")}</h3>
          <Separator className="mt-2 mb-4" />
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label={regionalText("Description")} error={errors.description?.message}>
              <Input
                placeholder={regionalText("Eg: Web Designer")}
               
                {...register("description")}
                aria-invalid={!!errors.description}
              />
            </FormField>

            <FormField label={regionalText("Location")} error={errors.location?.message}>
              <Controller
                control={control}
                name="location"
                render={({ field }) => (
                  <LocationAutocomplete
                    value={field.value || ""}
                    onChange={field.onChange}
                    placeholder={regionalText("City, State or ZIP...")}
                  />
                )}
              />
            </FormField>

            <FormField label={regionalText("Results Limit")} error={errors.resultsLimit?.message}>
              <Controller
                control={control}
                name="resultsLimit"
                render={({ field }) => (
                  <SelectField
                    placeholder={controlText("Select limit")}
                    options={RESULTS_LIMIT_OPTIONS}
                    value={String(field.value)}
                    onValueChange={(val) => field.onChange(Number(val))}
                  />
                )}
              />
            </FormField>
          </div>
        </div>

        <Separator />

        {/* ── Advanced Filters (collapsible) ───────────────── */}
        <div className="py-6">
          <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
            <CollapsibleTrigger asChild>
              <button
                type="button"
                className="flex w-full items-center justify-between rounded-md border px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <span>{regionalText("Advanced Filters")}</span>
                <ChevronDown
                  className={`size-4 transition-transform duration-200 ${advancedOpen ? "rotate-180" : ""}`}
                />
              </button>
            </CollapsibleTrigger>

            <CollapsibleContent className="mt-4">
              <div className="rounded-md border bg-muted/30 p-4">
                {/* Pro Tip Banner */}
                <div className="mb-4 flex items-start gap-2 rounded-md border border-primary/20 bg-primary/5 px-3 py-2">
                  <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" />
                  <p className="text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">{regionalText("PRO TIP:")}</span>{" "}{regionalText("Over-filtering can reduce results. Start broad to return the most.")}</p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <FormField label={regionalText("Job Title")} error={errors.jobTitle?.message}>
                    <Input placeholder={regionalText("Search...")} {...register("jobTitle")} />
                  </FormField>

                  <FormField label={regionalText("Department")} error={errors.department?.message}>
                    <Input placeholder={regionalText("Search...")} {...register("department")} />
                  </FormField>

                  <FormField label={regionalText("Management Levels")} error={errors.managementLevel?.message}>
                    <Controller
                      control={control}
                      name="managementLevel"
                      render={({ field }) => (
                        <SelectField
                          placeholder={regionalText("Choose Level")}
                          options={MANAGEMENT_LEVEL_OPTIONS}
                          value={field.value}
                          onValueChange={field.onChange}
                        />
                      )}
                    />
                  </FormField>

                  <FormField label={regionalText("Changed Jobs Within")} error={errors.changedJobsWithin?.message}>
                    <Controller
                      control={control}
                      name="changedJobsWithin"
                      render={({ field }) => (
                        <SelectField
                          placeholder={regionalText("Choose Period")}
                          options={CHANGED_JOBS_OPTIONS}
                          value={field.value}
                          onValueChange={field.onChange}
                        />
                      )}
                    />
                  </FormField>

                  <FormField label={regionalText("Skills")} error={errors.skills?.message}>
                    <Input placeholder={regionalText("Eg: Communication")} {...register("skills")} />
                  </FormField>

                  <FormField label={regionalText("Years of Experience")} error={errors.yearsOfExperience?.message}>
                    <Controller
                      control={control}
                      name="yearsOfExperience"
                      render={({ field }) => (
                        <SelectField
                          placeholder={regionalText("Choose Experience")}
                          options={YEARS_EXPERIENCE_OPTIONS}
                          value={field.value}
                          onValueChange={field.onChange}
                        />
                      )}
                    />
                  </FormField>

                  <FormField label={regionalText("Company Name or Domain")} error={errors.companyNameOrDomain?.message}>
                    <Input placeholder={regionalText("Search...")} {...register("companyNameOrDomain")} />
                  </FormField>

                  <FormField label={regionalText("Employee Count")} error={errors.employeeCount?.message}>
                    <Controller
                      control={control}
                      name="employeeCount"
                      render={({ field }) => (
                        <SelectField
                          placeholder={regionalText("Choose Count")}
                          options={EMPLOYEE_COUNT_OPTIONS}
                          value={field.value}
                          onValueChange={field.onChange}
                        />
                      )}
                    />
                  </FormField>

                  <FormField label={regionalText("Industry")} error={errors.industry?.message}>
                    <Input placeholder={regionalText("Search...")} {...register("industry")} />
                  </FormField>

                  <FormField label={regionalText("School")} error={errors.school?.message}>
                    <Input placeholder={regionalText("Search...")} {...register("school")} />
                  </FormField>
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>

        <Separator />

        {/* ── Save & Run Section ──────────────────────── */}
        <div className="pt-6">
          <h3 className="text-base font-semibold">{regionalText("Save & Run")}</h3>
          <Separator className="mt-2 mb-4" />

          <ListSelector
            value={listId || undefined}
            onChange={(value) =>
              setValue("listId", value, { shouldDirty: true, shouldValidate: true })
            }
            searchType={SearchType.PEOPLE}
            autoName={autoName}
          />

          {/* Action Buttons */}
          <div className="mt-4 flex items-center justify-end gap-3">
            <Button type="button" variant="ghost" onClick={onCancel} disabled={isLoading} className="text-muted-foreground">{regionalText("Cancel")}</Button>
            <Button
              type="submit"
              disabled={isLoading || !listId}
              className="min-w-32"
            >
              {isLoading ? regionalText("Searching...") : regionalText("Continue")}
              {!isLoading && <ArrowRight className="ml-2 size-4" />}
            </Button>
          </div>
          <SearchCostEstimate searchType={SearchType.PEOPLE} resultsLimit={values.resultsLimit} />
        </div>

      </div>
    </form>
  )
}
