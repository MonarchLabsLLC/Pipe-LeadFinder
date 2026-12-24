"use client"

import { useFeatureCopy } from "@/lib/localization/account-provider";
import { useEffect } from "react"
import { useForm, Controller, useWatch, type Resolver } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { influencerSearchSchema, type InfluencerSearchInput } from "@/lib/validators/search"
import { SearchType } from "@/generated/prisma/enums"
import { ChoiceRow, controlClass, OptionalSelect, SearchField, SearchFormShell } from "@/components/search/search-form-parts"
import { AUTO_LIST_ID, buildAutoListName } from "@/lib/search-summary"
import { LocationAutocomplete } from "@/components/ui/location-autocomplete"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"

// The configured discovery actor supports only these controls. Keeping this
// form aligned with its live input schema prevents users from selecting
// filters that would be silently ignored by the search provider.
const PLATFORMS = [
  { value: "instagram", label: "Instagram" },
  { value: "tiktok", label: "TikTok" },
  { value: "youtube", label: "YouTube" },
] as const

const CATEGORIES = [
  "art",
  "beauty",
  "business",
  "education",
  "fashion",
  "fitness",
  "food",
  "gaming",
  "health",
  "lifestyle",
  "music",
  "photography",
  "sports",
  "technology",
  "travel",
] as const

const LANGUAGES = [
  ["en", "English"],
  ["es", "Spanish"],
  ["fr", "French"],
  ["de", "German"],
  ["pt", "Portuguese"],
  ["it", "Italian"],
  ["ja", "Japanese"],
  ["ko", "Korean"],
  ["zh", "Chinese"],
  ["ar", "Arabic"],
  ["hi", "Hindi"],
] as const

function optionalNumberValue(value: string) {
  if (value === "") return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : undefined
}

function hashtagsValue(value: unknown) {
  if (Array.isArray(value)) return value
  if (typeof value !== "string") return []
  return value.split(",").map((item) => item.trim().replace(/^#/, "")).filter(Boolean)
}

interface InfluencerSearchFormProps {
  onSubmit: (data: InfluencerSearchInput & { listId?: string }) => void
  isLoading?: boolean
  /** Pre-fills the form (from the chat, a description or a past search). */
  initialValues?: Partial<InfluencerSearchInput>
}

const defaults: Partial<InfluencerSearchInput> = {
  platform: "instagram",
  resultsLimit: 10,
  hashtags: [],
  description: "",
  location: "",
  listId: AUTO_LIST_ID,
  accountType: "any",
  verified: false,
  language: "any",
}

function usesMoreFields(values?: Partial<InfluencerSearchInput>) {
  if (!values) return false
  const { followersFrom, followersTo, engagementRate, category, username, hashtags, verified, language, accountType } = values
  return Boolean(
    followersFrom || followersTo || engagementRate || category || username || hashtags?.length || verified ||
      (language && language !== "any") ||
      (accountType && accountType !== "any")
  )
}

export function InfluencerSearchForm({ onSubmit, isLoading, initialValues }: InfluencerSearchFormProps) {
  const regionalText = useFeatureCopy("search");
  const { register, handleSubmit, reset, control, setValue, formState: { errors } } = useForm<InfluencerSearchInput>({
    resolver: zodResolver(influencerSearchSchema) as Resolver<InfluencerSearchInput>,
    defaultValues: { ...defaults, ...initialValues },
  })
  const values = useWatch({ control })

  useEffect(() => {
    if (initialValues) reset({ ...defaults, ...initialValues })
  }, [initialValues, reset])

  return (
    <SearchFormShell
      searchType={SearchType.INFLUENCER}
      onSubmit={handleSubmit(onSubmit)}
      isLoading={isLoading}
      resultsLimit={values.resultsLimit}
      onResultsLimitChange={(limit) => setValue("resultsLimit", limit)}
      moreOpenByDefault={usesMoreFields(initialValues)}
      listId={values.listId}
      onListChange={(listId) => setValue("listId", listId)}
      autoName={buildAutoListName(SearchType.INFLUENCER, values)}
      hasErrors={Object.keys(errors).length > 0}
      more={
        <>
          <div className="grid gap-6 sm:grid-cols-2">
            <SearchField label={regionalText("Fewest followers")}>
              {(field) => (
                <Input {...field} type="number" min={0} inputMode="numeric" className={controlClass} placeholder="10000" {...register("followersFrom", { setValueAs: optionalNumberValue })} />
              )}
            </SearchField>
            <SearchField
              label={regionalText("Most followers")}
              error={errors.followersTo && regionalText("This must be more than the fewest followers.")}
            >
              {(field) => (
                <Input {...field} type="number" min={0} inputMode="numeric" className={controlClass} placeholder="100000" {...register("followersTo", { setValueAs: optionalNumberValue })} />
              )}
            </SearchField>
          </div>
          <SearchField label={regionalText("Category")}>
            {(field) => (
              <Controller
                control={control}
                name="category"
                render={({ field: { value, onChange } }) => (
                  <OptionalSelect
                    control={field}
                    options={CATEGORIES.map((category) => ({
                      value: category,
                      label: category === "business" ? "Business sector" : category,
                    }))}
                    value={value}
                    onChange={onChange}
                  />
                )}
              />
            )}
          </SearchField>
          <SearchField label={regionalText("Hashtags")} hint={regionalText("Separate hashtags with commas.")}>
            {(field) => (
              <Input {...field} className={controlClass} placeholder={regionalText("fitness, wellness, coaching")} {...register("hashtags", { setValueAs: hashtagsValue })} />
            )}
          </SearchField>
          <SearchField label={regionalText("Language")}>
            {(field) => (
              <Controller
                control={control}
                name="language"
                render={({ field: { value, onChange } }) => (
                  <OptionalSelect
                    control={field}
                    options={LANGUAGES.map(([code, label]) => ({ value: code, label }))}
                    value={value === "any" ? undefined : value}
                    onChange={(next) => onChange(next ?? "any")}
                  />
                )}
              />
            )}
          </SearchField>
          <SearchField label={regionalText("Account type")}>
            {(field) => (
              <Controller
                control={control}
                name="accountType"
                render={({ field: { value, onChange } }) => (
                  <OptionalSelect
                    control={field}
                    options={[
                      { value: "business", label: "Business account" },
                      { value: "creator", label: "Creator account" },
                    ]}
                    value={value === "any" ? undefined : value}
                    onChange={(next) => onChange(next ?? "any")}
                  />
                )}
              />
            )}
          </SearchField>
          <SearchField
            label={regionalText("Minimum engagement (%)")}
            hint={regionalText("The share of followers who like or comment. 2 is a good start.")}
            error={errors.engagementRate && regionalText("Enter an engagement rate between 0.1% and 50%.")}
          >
            {(field) => (
              <Input {...field} type="number" min="0.1" max="50" step="0.1" inputMode="decimal" className={controlClass} placeholder="2" {...register("engagementRate", { setValueAs: optionalNumberValue })} />
            )}
          </SearchField>
          <SearchField label={regionalText("A word in their account name")}>
            {(field) => (
              <Input {...field} autoCapitalize="none" autoCorrect="off" spellCheck={false} className={controlClass} {...register("username")} />
            )}
          </SearchField>
          <label className="flex min-h-11 cursor-pointer items-start gap-3">
            <Controller
              name="verified"
              control={control}
              render={({ field }) => (
                <Checkbox checked={field.value ?? false} onCheckedChange={field.onChange} className="mt-0.5 size-5" />
              )}
            />
            <span>
              <span className="block text-base font-semibold">{regionalText("Verified accounts only")}</span>
              <span className="block text-sm text-muted-foreground">{regionalText("Few smaller creators are verified, so this can shrink results a lot.")}</span>
            </span>
          </label>
        </>
      }
    >
      <ChoiceRow
        legend={regionalText("Where do they post?")}
        options={PLATFORMS}
        value={values.platform ?? "instagram"}
        onChange={(platform) => setValue("platform", platform as InfluencerSearchInput["platform"])}
      />
      <SearchField
        label={regionalText("What do they post about?")}
        error={errors.description && regionalText("Type a topic, like fitness or cooking.")}
      >
        {(field) => (
          <Input {...field} {...register("description")} className={controlClass} placeholder={regionalText("For example: healthy cooking")} />
        )}
      </SearchField>
      <SearchField
        label={regionalText("Which country or city?")}
        hint={regionalText("A country gives you the most results.")}
        error={errors.location && regionalText("Type a country or city.")}
      >
        {(field) => (
          <Controller
            name="location"
            control={control}
            render={({ field: location }) => (
              <LocationAutocomplete
                inputProps={field}
                inputRef={location.ref}
                inputClassName={controlClass}
                value={location.value || ""}
                onChange={location.onChange}
                placeholder={regionalText("For example: United States")}
              />
            )}
          />
        )}
      </SearchField>
    </SearchFormShell>
  )
}
