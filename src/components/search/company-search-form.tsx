"use client"

import { useFeatureCopy as useControlLocale } from "@/lib/localization/account-provider";
import { useFeatureCopy } from "@/lib/localization/account-provider";
import { useEffect } from "react"
import { useForm, Controller, useWatch, type Resolver } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowRight } from "lucide-react"
import { companySearchSchema, type CompanySearchInput } from "@/lib/validators/search"
import { SearchType } from "@/generated/prisma/enums"
import { ListSelector } from "@/components/search/list-selector"
import { SearchCostEstimate } from "@/components/search/search-cost-estimate"
import { AUTO_LIST_ID, buildAutoListName } from "@/lib/search-summary"
import { LocationAutocomplete } from "@/components/ui/location-autocomplete"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface CompanySearchFormProps {
  onSubmit: (data: CompanySearchInput & { listId?: string }) => void
  onCancel: () => void
  isLoading?: boolean
  /** Pre-fills the form (an example chip or "Describe who you want"). */
  initialValues?: Partial<CompanySearchInput>
}

export function CompanySearchForm({ onSubmit, onCancel, isLoading, initialValues }: CompanySearchFormProps) {
  const controlText = useControlLocale("interface-controls");
  const regionalText = useFeatureCopy("search");
  const defaults: Partial<CompanySearchInput> = {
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
  } = useForm<CompanySearchInput>({
    resolver: zodResolver(companySearchSchema) as Resolver<CompanySearchInput>,
    defaultValues: { ...defaults, ...initialValues },
  })
  const values = useWatch({ control })
  const listId = values.listId
  const autoName = buildAutoListName(SearchType.COMPANY, values)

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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="description" className="text-sm font-medium text-foreground">{regionalText("Description")}</Label>
              <Input
                id="description"
                placeholder={regionalText("Eg: Web Designer")}
               
                {...register("description")}
              />
              {errors.description && (
                <p className="text-xs text-destructive">{errors.description.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="location" className="text-sm font-medium text-foreground">{regionalText("Location")}</Label>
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
              {errors.location && (
                <p className="text-xs text-destructive">{errors.location.message}</p>
              )}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="resultsLimit" className="text-sm font-medium text-foreground">{regionalText("Results Limit")}</Label>
              <Controller
                name="resultsLimit"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value?.toString() ?? "10"}
                    onValueChange={(val) => field.onChange(Number(val))}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder={controlText("Select limit")} />
                    </SelectTrigger>
                    <SelectContent>
                      {[10, 25, 50].map((val) => (
                        <SelectItem key={val} value={val.toString()}>
                          {val}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.resultsLimit && (
                <p className="text-xs text-destructive">{errors.resultsLimit.message}</p>
              )}
            </div>
          </div>
        </div>

        <Separator />

        {/* ── Filters Section ─────────────────────────── */}
        <div className="py-6">
          <h3 className="text-base font-semibold">{regionalText("Filters")}</h3>
          <Separator className="mt-2 mb-4" />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="industry" className="text-sm font-medium text-foreground">{regionalText("Industry")}</Label>
              <Input
                id="industry"
                placeholder={regionalText("Search...")}
               
                {...register("industry")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="companyName" className="text-sm font-medium text-foreground">{regionalText("Company Name")}</Label>
              <Input
                id="companyName"
                placeholder={regionalText("Search...")}
               
                {...register("companyName")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="domain" className="text-sm font-medium text-foreground">{regionalText("Domain")}</Label>
              <Input
                id="domain"
                placeholder={regionalText("Search...")}
               
                {...register("domain")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="technologies" className="text-sm font-medium text-foreground">{regionalText("Technologies")}</Label>
              <Input
                id="technologies"
                placeholder={regionalText("Search...")}
               
                {...register("technologies")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="keyword" className="text-sm font-medium text-foreground">{regionalText("Keyword")}</Label>
              <Input
                id="keyword"
                placeholder={regionalText("Search...")}
               
                {...register("keyword")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="employeeCount" className="text-sm font-medium text-foreground">{regionalText("Employee Count")}</Label>
              <Controller
                name="employeeCount"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value ?? ""}
                    onValueChange={(val) => field.onChange(val || undefined)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder={regionalText("Choose Count")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1-10">1-10</SelectItem>
                      <SelectItem value="11-50">11-50</SelectItem>
                      <SelectItem value="51-200">51-200</SelectItem>
                      <SelectItem value="201-500">201-500</SelectItem>
                      <SelectItem value="501-1000">501-1,000</SelectItem>
                      <SelectItem value="1001-5000">1,001-5,000</SelectItem>
                      <SelectItem value="5001-10000">5,001-10,000</SelectItem>
                      <SelectItem value="10001+">10,001+</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

          </div>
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
            searchType={SearchType.COMPANY}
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
          <SearchCostEstimate searchType={SearchType.COMPANY} resultsLimit={values.resultsLimit} />
        </div>

      </div>
    </form>
  )
}
