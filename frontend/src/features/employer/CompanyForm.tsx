import { companyInputSchema, type EmployerCompany } from "@compilex/shared";
import { useSaveCompany } from "@/api/jobs";
import { Field, TextField } from "@/components/Field";
import { Notice } from "@/components/Notice";
import { Button } from "@/components/ui/button";
import { useForm } from "@/lib/use-form";

/** Without a company, it makes a new one. */
export function CompanyForm({ company, onDone }: { company?: EmployerCompany; onDone: () => void }) {
  const save = useSaveCompany(company?.id ?? null);
  const { onSubmit, errors, message, isBusy } = useForm({
    schema: companyInputSchema,
    read: (data) => ({ name: data.get("name"), website: data.get("website") || null, about: data.get("about") }),
    submit: async (values) => {
      await save.mutateAsync(values);
      onDone();
    },
  });
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {company?.status === "approved" && !company.isPractice && (
        <Notice>After a change, an admin reads it again. Until then, nobody finds the jobs of this company.</Notice>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="name" label="Name of the company" autoFocus autoComplete="organization" maxLength={80} defaultValue={company?.name} error={errors["name"]} />
        <Field
          name="website"
          type="url"
          label="Website"
          placeholder="https://example.com"
          maxLength={200}
          defaultValue={company?.website ?? ""}
          hint="You can leave it empty."
          error={errors["website"]}
        />
      </div>
      <TextField
        name="about"
        label="What the company does"
        rows={5}
        maxLength={1000}
        defaultValue={company?.about}
        hint="Between 20 and 1,000 characters."
        error={errors["about"]}
      />
      {message && <Notice kind="error">{message}</Notice>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={isBusy}>
          {isBusy ? "Saving..." : company?.isPractice ? "Save" : "Send for approval"}
        </Button>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
