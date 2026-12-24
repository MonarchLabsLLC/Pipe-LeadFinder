"use client"

import { useFeatureCopy } from "@/lib/localization/account-provider";
import { useEffect } from "react"
import { useForm, useWatch, type Resolver } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { domainSearchSchema, type DomainSearchInput } from "@/lib/validators/search"
import { SearchType } from "@/generated/prisma/enums"
import { controlClass, SearchField, SearchFormShell } from "@/components/search/search-form-parts"
import { AUTO_LIST_ID, buildAutoListName } from "@/lib/search-summary"
import { Input } from "@/components/ui/input"

interface DomainSearchFormProps {
  onSubmit: (data: DomainSearchInput & { listId?: string }) => void
  isLoading?: boolean
  /** Pre-fills the form (from the chat, a description or a past search). */
  initialValues?: Partial<DomainSearchInput>
}

const defaults: Partial<DomainSearchInput> = {
  companyNameOrWebsite: "",
  resultsLimit: 10,
  listId: AUTO_LIST_ID,
}

export function DomainSearchForm({ onSubmit, isLoading, initialValues }: DomainSearchFormProps) {
  const regionalText = useFeatureCopy("search");
  const { register, handleSubmit, reset, control, setValue, formState: { errors } } = useForm<DomainSearchInput>({
    resolver: zodResolver(domainSearchSchema) as Resolver<DomainSearchInput>,
    defaultValues: { ...defaults, ...initialValues },
  })
  const values = useWatch({ control })

  useEffect(() => {
    if (initialValues) reset({ ...defaults, ...initialValues })
  }, [initialValues, reset])

  return (
    <SearchFormShell
      searchType={SearchType.DOMAIN}
      onSubmit={handleSubmit(onSubmit)}
      isLoading={isLoading}
      resultsLimit={values.resultsLimit}
      onResultsLimitChange={(limit) => setValue("resultsLimit", limit)}
      listId={values.listId}
      onListChange={(listId) => setValue("listId", listId)}
      autoName={buildAutoListName(SearchType.DOMAIN, values)}
      hasErrors={Object.keys(errors).length > 0}
    >
      <SearchField
        label={regionalText("Which company?")}
        hint={regionalText("Type its website if you know it. The name works too.")}
        error={errors.companyNameOrWebsite && regionalText("Type the company's name or website.")}
      >
        {(field) => (
          <Input
            {...field}
            {...register("companyNameOrWebsite")}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className={controlClass}
            placeholder={regionalText("For example: acme.com")}
          />
        )}
      </SearchField>
    </SearchFormShell>
  )
}
