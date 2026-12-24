"use client"

import { useFeatureCopy } from "@/lib/localization/account-provider";
import { useEffect } from "react"
import { useForm, Controller, useWatch, type Resolver } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { peopleSearchSchema, type PeopleSearchInput } from "@/lib/validators/search"
import { SearchType } from "@/generated/prisma/enums"
import { controlClass, OptionalSelect, SearchField, SearchFormShell } from "@/components/search/search-form-parts"
import { EMPLOYEE_COUNT_OPTIONS } from "@/components/search/search-guide"
import { AUTO_LIST_ID, buildAutoListName } from "@/lib/search-summary"
import { LocationAutocomplete } from "@/components/ui/location-autocomplete"
import { Input } from "@/components/ui/input"

interface PeopleSearchFormProps {
  onSubmit: (data: PeopleSearchInput & { listId?: string }) => void
  isLoading?: boolean
  /** Pre-fills the form (from the chat, a description or a past search). */
  initialValues?: Partial<PeopleSearchInput>
}

const defaults: Partial<PeopleSearchInput> = {
  description: "",
  location: "",
  resultsLimit: 10,
  listId: AUTO_LIST_ID,
}

const MORE_TEXT_FIELDS = [
  { name: "industry", label: "What industry are they in?", placeholder: "For example: insurance" },
  { name: "companyNameOrDomain", label: "Which company do they work for?", placeholder: "For example: acme.com" },
  { name: "jobTitle", label: "Exact job title", placeholder: "For example: Office Manager" },
  { name: "department", label: "Department", placeholder: "For example: sales" },
  { name: "skills", label: "Skills", placeholder: "For example: bookkeeping" },
  { name: "school", label: "School they went to", placeholder: "For example: Ohio State" },
] as const

const MORE_SELECT_FIELDS = [
  { name: "employeeCount", label: "How big is their company?", options: EMPLOYEE_COUNT_OPTIONS },
  {
    name: "managementLevel",
    label: "How senior are they?",
    options: [
      { value: "entry", label: "Entry Level" },
      { value: "senior", label: "Senior" },
      { value: "manager", label: "Manager" },
      { value: "director", label: "Director" },
      { value: "vp", label: "VP" },
      { value: "c-level", label: "C-Level" },
      { value: "owner", label: "Owner / Partner" },
    ],
  },
  {
    name: "yearsOfExperience",
    label: "Years of Experience",
    options: [
      { value: "0-1", label: "0-1 years" },
      { value: "1-3", label: "1-3 years" },
      { value: "3-5", label: "3-5 years" },
      { value: "5-10", label: "5-10 years" },
      { value: "10+", label: "10+ years" },
    ],
  },
  {
    name: "changedJobsWithin",
    label: "Started a new job recently?",
    options: [{ value: "90", label: "Last 90 days" }],
  },
] as const

function usesMoreFields(values?: Partial<PeopleSearchInput>) {
  return [...MORE_TEXT_FIELDS, ...MORE_SELECT_FIELDS].some(({ name }) => Boolean(values?.[name]))
}

export function PeopleSearchForm({ onSubmit, isLoading, initialValues }: PeopleSearchFormProps) {
  const regionalText = useFeatureCopy("search");
  const { register, handleSubmit, reset, control, setValue, formState: { errors } } = useForm<PeopleSearchInput>({
    resolver: zodResolver(peopleSearchSchema) as Resolver<PeopleSearchInput>,
    defaultValues: { ...defaults, ...initialValues },
  })
  const values = useWatch({ control })

  useEffect(() => {
    if (initialValues) reset({ ...defaults, ...initialValues })
  }, [initialValues, reset])

  return (
    <SearchFormShell
      searchType={SearchType.PEOPLE}
      onSubmit={handleSubmit(onSubmit)}
      isLoading={isLoading}
      resultsLimit={values.resultsLimit}
      onResultsLimitChange={(limit) => setValue("resultsLimit", limit)}
      moreOpenByDefault={usesMoreFields(initialValues)}
      listId={values.listId}
      onListChange={(listId) => setValue("listId", listId)}
      autoName={buildAutoListName(SearchType.PEOPLE, values)}
      hasErrors={Object.keys(errors).length > 0}
      more={
        <>
          <p className="text-base text-muted-foreground">{regionalText("Each answer here narrows the search. Fill in one or two at most.")}</p>
          {MORE_TEXT_FIELDS.map(({ name, label, placeholder }) => (
            <SearchField key={name} label={regionalText(label)}>
              {(field) => <Input {...field} {...register(name)} className={controlClass} placeholder={regionalText(placeholder)} />}
            </SearchField>
          ))}
          {MORE_SELECT_FIELDS.map(({ name, label, options }) => (
            <SearchField key={name} label={regionalText(label)}>
              {(field) => (
                <Controller
                  control={control}
                  name={name}
                  render={({ field: { value, onChange } }) => (
                    <OptionalSelect control={field} options={options} value={value} onChange={onChange} />
                  )}
                />
              )}
            </SearchField>
          ))}
        </>
      }
    >
      <SearchField
        label={regionalText("What is their job?")}
        error={errors.description && regionalText("Type a job, like office manager.")}
      >
        {(field) => (
          <Input {...field} {...register("description")} className={controlClass} placeholder={regionalText("For example: office manager")} />
        )}
      </SearchField>
      <SearchField label={regionalText("Where?")} hint={regionalText("Leave this empty to look everywhere.")}>
        {(field) => (
          <Controller
            control={control}
            name="location"
            render={({ field: location }) => (
              <LocationAutocomplete
                inputProps={field}
                inputRef={location.ref}
                inputClassName={controlClass}
                value={location.value || ""}
                onChange={location.onChange}
                placeholder={regionalText("For example: Tampa, FL")}
              />
            )}
          />
        )}
      </SearchField>
    </SearchFormShell>
  )
}
