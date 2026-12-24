"use client"

import { useFeatureCopy } from "@/lib/localization/account-provider";
import { useEffect } from "react"
import { useForm, Controller, useWatch, type Resolver } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { companySearchSchema, type CompanySearchInput } from "@/lib/validators/search"
import { SearchType } from "@/generated/prisma/enums"
import { controlClass, OptionalSelect, SearchField, SearchFormShell } from "@/components/search/search-form-parts"
import { EMPLOYEE_COUNT_OPTIONS } from "@/components/search/search-guide"
import { AUTO_LIST_ID, buildAutoListName } from "@/lib/search-summary"
import { LocationAutocomplete } from "@/components/ui/location-autocomplete"
import { Input } from "@/components/ui/input"

interface CompanySearchFormProps {
  onSubmit: (data: CompanySearchInput & { listId?: string }) => void
  isLoading?: boolean
  /** Pre-fills the form (from the chat, a description or a past search). */
  initialValues?: Partial<CompanySearchInput>
}

const defaults: Partial<CompanySearchInput> = {
  description: "",
  location: "",
  resultsLimit: 10,
  listId: AUTO_LIST_ID,
}

const MORE_FIELDS = ["employeeCount", "industry", "companyName", "domain", "technologies", "keyword"] as const

const MORE_TEXT_FIELDS = [
  { name: "industry", label: "What industry are they in?", placeholder: "For example: insurance" },
  { name: "companyName", label: "Company name", placeholder: "For example: Acme" },
  { name: "domain", label: "Company website", placeholder: "For example: acme.com" },
  { name: "technologies", label: "Software they use", placeholder: "For example: Shopify" },
  { name: "keyword", label: "A word that describes them", placeholder: "For example: organic" },
] as const

export function CompanySearchForm({ onSubmit, isLoading, initialValues }: CompanySearchFormProps) {
  const regionalText = useFeatureCopy("search");
  const { register, handleSubmit, reset, control, setValue, setError, formState: { errors } } = useForm<CompanySearchInput>({
    resolver: zodResolver(companySearchSchema) as Resolver<CompanySearchInput>,
    defaultValues: { ...defaults, ...initialValues },
  })
  const values = useWatch({ control })

  useEffect(() => {
    if (initialValues) reset({ ...defaults, ...initialValues })
  }, [initialValues, reset])

  return (
    <SearchFormShell
      searchType={SearchType.COMPANY}
      onSubmit={handleSubmit(onSubmit, (invalid) => {
        // "Enter at least one criterion" belongs to no field, so point at the first question.
        if (!Object.keys(invalid).some((key) => key in companySearchSchema.shape))
          setError("description", { type: "required" }, { shouldFocus: true })
      })}
      isLoading={isLoading}
      resultsLimit={values.resultsLimit}
      onResultsLimitChange={(limit) => setValue("resultsLimit", limit)}
      moreOpenByDefault={MORE_FIELDS.some((name) => Boolean(initialValues?.[name]))}
      listId={values.listId}
      onListChange={(listId) => setValue("listId", listId)}
      autoName={buildAutoListName(SearchType.COMPANY, values)}
      hasErrors={Object.keys(errors).length > 0}
      more={
        <>
          <SearchField label={regionalText("How many people work there?")}>
            {(field) => (
              <Controller
                control={control}
                name="employeeCount"
                render={({ field: { value, onChange } }) => (
                  <OptionalSelect control={field} options={EMPLOYEE_COUNT_OPTIONS} value={value} onChange={onChange} />
                )}
              />
            )}
          </SearchField>
          {MORE_TEXT_FIELDS.map(({ name, label, placeholder }) => (
            <SearchField key={name} label={regionalText(label)}>
              {(field) => <Input {...field} {...register(name)} className={controlClass} placeholder={regionalText(placeholder)} />}
            </SearchField>
          ))}
        </>
      }
    >
      <SearchField
        label={regionalText("What kind of company?")}
        error={errors.description && regionalText("Type a kind of company, like marketing agency.")}
      >
        {(field) => (
          <Input {...field} {...register("description")} className={controlClass} placeholder={regionalText("For example: marketing agency")} />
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
                placeholder={regionalText("For example: Ohio")}
              />
            )}
          />
        )}
      </SearchField>
    </SearchFormShell>
  )
}
