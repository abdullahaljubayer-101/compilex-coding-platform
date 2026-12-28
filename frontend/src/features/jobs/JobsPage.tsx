import { jobFilterSchema, jobLevelNames, jobPlaceNames, jobTypeNames, type JobFilter, type JobList } from "@compilex/shared";
import { Download, Search } from "lucide-react";
import type { FormEvent } from "react";
import { NavigationType, useNavigationType, useSearchParams } from "react-router";
import { useJobs } from "@/api/jobs";
import { Field } from "@/components/Field";
import { LoadFailed } from "@/components/LoadFailed";
import { Loading, Page, PageHeading } from "@/components/Page";
import { Pages } from "@/components/Pages";
import { SelectField } from "@/components/SelectField";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { count } from "@/lib/utils";
import { JobCard } from "./JobCard";
import { NextStep } from "./NextStep";

const JobsPage = () => (
  <Page title="Jobs">
    <div className="mx-auto max-w-6xl">
      <PageHeading title="Jobs">
        Find a first job, an internship or the next step. Jobs with the label "Sample" are made up, so you can try everything out.
      </PageHeading>
      <Board />
    </div>
  </Page>
);

export default JobsPage;

/** Reads the filters from the address. What makes no sense there is left out. */
function readFilter(params: URLSearchParams): JobFilter {
  const { type, level, place, search } = jobFilterSchema.shape;
  return {
    search: search.safeParse(params.get("search") ?? "").data ?? "",
    type: type.safeParse(params.get("type")).data,
    level: level.safeParse(params.get("level")).data,
    place: place.safeParse(params.get("place")).data,
  };
}

const toQuery = (values: Record<string, unknown>) =>
  new URLSearchParams(Object.entries(values).filter((entry): entry is [string, string] => typeof entry[1] === "string" && entry[1] !== ""));

function Board() {
  // The search lives in the address, so the back button, a reload and a shared link keep it.
  const [params, setParams] = useSearchParams();
  const filter = readFilter(params);
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
  const { data, error, refetch } = useJobs(toQuery({ ...filter, page: String(page) }).toString());

  // Back and forward fill the form again. After a search it stays as it is, so nothing typed meanwhile gets lost.
  const formKey = useNavigationType() === NavigationType.Pop ? toQuery({ ...filter }).toString() : "typed";

  function onSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setParams(toQuery(Object.fromEntries(new FormData(event.currentTarget))));
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-8">
      <Panel aria-label="Search" className="sm:p-5">
        <form key={formKey} onSubmit={onSearch} role="search" className="grid grid-cols-2 items-end gap-4 lg:grid-cols-1">
          <div className="col-span-full">
            <Field name="search" type="search" label="Search" placeholder="Title, company, place, skill" maxLength={100} defaultValue={filter.search} />
          </div>
          <SelectField name="type" label="Type" none="All types" options={jobTypeNames} defaultValue={filter.type ?? ""} />
          <SelectField name="level" label="Level" none="All levels" options={jobLevelNames} defaultValue={filter.level ?? ""} />
          <SelectField name="place" label="Place" none="Everywhere" options={jobPlaceNames} defaultValue={filter.place ?? ""} />
          <Button type="submit" className="h-11">
            <Search aria-hidden /> Search
          </Button>
        </form>
      </Panel>
      <div className="min-w-0 space-y-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        {error && <LoadFailed error={error} onRetry={() => void refetch()} />}
        {!data && !error && <Loading what="the jobs" />}
        {data && !error && <Results {...data} page={page} filter={filter} />}
      </div>
      {/* Below the jobs on a phone, and below the search on a large screen. */}
      <NextStep />
    </div>
  );
}

function Results({ jobs, total, pageSize, page, filter }: JobList & { page: number; filter: JobFilter }) {
  const query = toQuery({ ...filter });
  const isFiltered = query.size > 0;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p role="status" className="text-sm text-muted-foreground">
          {count(total, isFiltered ? "job" : "open job")}
          {isFiltered && (total === 1 ? " fits your search" : " fit your search")}
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
          {isFiltered && <TextLink to="/jobs">Show all jobs</TextLink>}
          {total > 0 && (
            <Button asChild variant="outline" size="sm">
              <a href={`/api/jobs/export.csv?${query}`} download>
                <Download aria-hidden /> Save as CSV
              </a>
            </Button>
          )}
        </div>
      </div>
      {jobs.length === 0 ? (
        <Panel className="space-y-3 text-center text-muted-foreground">
          <p>{total > 0 ? "There is nothing on this page." : "No job fits this search. Try fewer words, or leave out a filter."}</p>
          <TextLink to="/jobs">Show all jobs</TextLink>
        </Panel>
      ) : (
        <ul className="space-y-4">
          {jobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </ul>
      )}
      <Pages page={page} count={Math.ceil(total / pageSize)} addressOf={(page) => `?${toQuery({ ...filter, page: String(page) })}`} />
    </>
  );
}
