"use client"

import { useFeatureCopy } from "@/lib/localization/account-provider";
import { useEffect } from "react"
import { useForm, Controller, useWatch, type Resolver } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { localSearchSchema, type LocalSearchInput } from "@/lib/validators/search"
import { SearchType } from "@/generated/prisma/enums"
import { controlClass, SearchField, SearchFormShell } from "@/components/search/search-form-parts"
import { AUTO_LIST_ID, buildAutoListName } from "@/lib/search-summary"
import { LocationAutocomplete } from "@/components/ui/location-autocomplete"
import { Input } from "@/components/ui/input"

interface LocalSearchFormProps {
  onSubmit: (data: LocalSearchInput & { listId?: string }) => void
  isLoading?: boolean
  /** Pre-fills the form (from the chat, a description or a past search). */
  initialValues?: Partial<LocalSearchInput>
}

const defaults: Partial<LocalSearchInput> = {
  businessType: "",
  location: "",
  resultsLimit: 10,
  listId: AUTO_LIST_ID,
}

export function LocalSearchForm({ onSubmit, isLoading, initialValues }: LocalSearchFormProps) {
  const regionalText = useFeatureCopy("search");
  const { register, handleSubmit, reset, control, setValue, formState: { errors } } = useForm<LocalSearchInput>({
    resolver: zodResolver(localSearchSchema) as Resolver<LocalSearchInput>,
    defaultValues: { ...defaults, ...initialValues },
  })
  const values = useWatch({ control })

  useEffect(() => {
    if (initialValues) reset({ ...defaults, ...initialValues })
  }, [initialValues, reset])

  return (
    <SearchFormShell
      searchType={SearchType.LOCAL}
      onSubmit={handleSubmit(onSubmit)}
      isLoading={isLoading}
      resultsLimit={values.resultsLimit}
      onResultsLimitChange={(limit) => setValue("resultsLimit", limit)}
      listId={values.listId}
      onListChange={(listId) => setValue("listId", listId)}
      autoName={buildAutoListName(SearchType.LOCAL, values)}
      hasErrors={Object.keys(errors).length > 0}
    >
      <SearchField
        label={regionalText("What kind of business?")}
        error={errors.businessType && regionalText("Type a kind of business, like dentist or roofer.")}
      >
        {(field) => (
          <Input {...field} {...register("businessType")} className={controlClass} placeholder={regionalText("For example: hair salon")} />
        )}
      </SearchField>
      <SearchField
        label={regionalText("Where?")}
        hint={regionalText("A town or city works best.")}
        error={errors.location && regionalText("Type a town or city.")}
      >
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
