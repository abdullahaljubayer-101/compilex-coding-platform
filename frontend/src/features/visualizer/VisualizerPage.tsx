import type { AlgorithmId } from "@compilex/shared";
import { useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router";
import { Field } from "@/components/Field";
import { Page, PageHeading } from "@/components/Page";
import { Tabs } from "@/components/Tabs";
import { TextButton, TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { algorithms, type Algorithm } from "./algorithms";
import { breadthFirst, depthFirst } from "./graphs";
import { inOrder, limits, parseGraph, parseNumbers, parseSortedNumbers, parseStart, parseWanted } from "./input";
import { graphLegend, pivotLegend, searchLegend, sortLegend } from "./legends";
import { Bars, GraphPicture, Row } from "./pictures";
import { binarySearch } from "./searching";
import { bubbleSort, mergeSort, quickSort } from "./sorting";
import { Stage } from "./Stage";

/** Everything happens in the browser. Nothing that somebody writes here is sent anywhere. */
export default function VisualizerPage() {
  // The address keeps the algorithm, so a link can lead to it.
  const [params, setParams] = useSearchParams();
  const algorithm = algorithms.find(({ id }) => id === params.get("algorithm")) ?? algorithms[0];
  const choose = (id: AlgorithmId) => setParams({ algorithm: id }, { replace: true, preventScrollReset: true });
  const View = views[algorithm.kind];

  return (
    <Page title="Visualizer">
      <div className="mx-auto max-w-7xl">
        <PageHeading title="Visualizer">See how famous algorithms work, one step after the other, with your own numbers.</PageHeading>
        <div className="space-y-6">
          <Tabs label="Algorithm" tabs={algorithms} current={algorithm.id} onChoose={choose} />
          <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <View algorithm={algorithm} />
          </div>
        </div>
      </div>
    </Page>
  );
}

const views = { sort: SortView, search: SearchView, graph: GraphView } satisfies Record<Algorithm["kind"], unknown>;
const sorts = { "bubble-sort": bubbleSort, "merge-sort": mergeSort, "quick-sort": quickSort };

const numbersHint = `${limits.fewest} to ${limits.most} whole numbers from ${limits.smallest} to ${limits.biggest}, with commas or spaces between them.`;

type ViewProps = { algorithm: Algorithm };

function SortView({ algorithm }: ViewProps) {
  const [values, setValues] = useState([5, 2, 9, 1, 7, 4]);
  const [round, setRound] = useState(0);
  const sort = sorts[algorithm.id as keyof typeof sorts];
  return (
    <>
      <Stage
        // Other numbers or another algorithm start from the beginning.
        key={`${algorithm.id} ${round}`}
        title={algorithm.label}
        steps={sort(values)}
        comesIntoView={round > 0}
        legend={algorithm.id === "quick-sort" ? [...sortLegend, pivotLegend] : sortLegend}
      >
        {(step) => <Bars step={step} />}
      </Stage>
      <Side algorithm={algorithm}>
        <OwnInput
          fields={[{ name: "numbers", label: "Numbers", hint: numbersHint, start: "5, 2, 9, 1, 7, 4" }]}
          onSubmit={({ numbers = "" }) => {
            const parsed = parseNumbers(numbers);
            if (parsed.problem !== undefined) return { numbers: parsed.problem };
            setValues(parsed.value);
            setRound(round + 1);
            return {};
          }}
        />
      </Side>
    </>
  );
}

function SearchView({ algorithm }: ViewProps) {
  const [{ values, wanted }, setInput] = useState({ values: [3, 8, 12, 19, 27, 34, 41, 56], wanted: 34 });
  const [round, setRound] = useState(0);
  return (
    <>
      <Stage key={round} title={algorithm.label} steps={binarySearch(values, wanted)} comesIntoView={round > 0} legend={searchLegend}>
        {(step) => <Row step={step} />}
      </Stage>
      <Side algorithm={algorithm}>
        <OwnInput
          fields={[
            { name: "numbers", label: "Numbers, from small to big", hint: numbersHint, start: "3, 8, 12, 19, 27, 34, 41, 56" },
            { name: "wanted", label: "Number to find", start: "34", isNumber: true },
          ]}
          help={(texts, change) => {
            const numbers = parseNumbers(texts["numbers"] ?? "").value;
            // Only when this is the one thing that is wrong.
            if (!numbers || parseSortedNumbers(texts["numbers"] ?? "").value) return null;
            return <TextButton onClick={() => change("numbers", inOrder(numbers).join(", "))}>Put the numbers in order</TextButton>;
          }}
          onSubmit={({ numbers = "", wanted = "" }) => {
            const [list, number] = [parseSortedNumbers(numbers), parseWanted(wanted)];
            if (list.problem !== undefined || number.problem !== undefined) return { numbers: list.problem, wanted: number.problem };
            setInput({ values: list.value, wanted: number.value });
            setRound(round + 1);
            return {};
          }}
        />
      </Side>
    </>
  );
}

const exampleGraph = "A-B, A-C, B-D, B-E, C-F, E-F";

function GraphView({ algorithm }: ViewProps) {
  const [{ graph, start }, setInput] = useState({ graph: parseGraph(exampleGraph).value!, start: "A" });
  const [round, setRound] = useState(0);
  const isBreadth = algorithm.id === "breadth-first";
  const steps = (isBreadth ? breadthFirst : depthFirst)(graph, start);
  return (
    <>
      <Stage
        key={`${algorithm.id} ${round}`}
        title={algorithm.label}
        steps={steps}
        comesIntoView={round > 0}
        legend={graphLegend(isBreadth ? "In the queue" : "On the way back")}
      >
        {(step) => <GraphPicture graph={graph} step={step} waitingLabel={isBreadth ? "Queue" : "Way back"} />}
      </Stage>
      <Side algorithm={algorithm}>
        <OwnInput
          fields={[
            {
              name: "graph",
              label: "Connections",
              hint: `Like A-B, A-C. At most ${limits.nodes} points and ${limits.edges} connections, with names of one or two letters or digits.`,
              start: exampleGraph,
            },
            { name: "start", label: "Begin at", start: "A" },
          ]}
          onSubmit={(texts) => {
            const parsed = parseGraph(texts["graph"] ?? "");
            const first = parseStart(texts["start"] ?? "", parsed.value);
            if (parsed.problem !== undefined || first.problem !== undefined) return { graph: parsed.problem, start: first.problem };
            setInput({ graph: parsed.value, start: first.value });
            setRound(round + 1);
            return {};
          }}
        />
      </Side>
    </>
  );
}

const Side = ({ algorithm: { label, about, speed }, children }: ViewProps & { children: ReactNode }) => (
  <div className="space-y-6">
    <Panel aria-labelledby="own-input" className="space-y-4 p-4 sm:p-6">
      <h2 id="own-input" className="text-lg font-semibold">
        Try your own input
      </h2>
      {children}
    </Panel>
    <Panel aria-labelledby="about" className="space-y-3 p-4 leading-7 text-gray-300 sm:p-6">
      <h2 id="about" className="text-lg font-semibold text-white">
        How {label.replace(/ \(.*/, "").toLowerCase()} works
      </h2>
      <p>{about}</p>
      <p>{speed}</p>
      <p className="text-sm">
        Want to write one yourself? <TextLink to="/practice?category=algorithms">Practice with algorithm problems</TextLink>
      </p>
    </Panel>
  </div>
);

type Texts = Record<string, string>;

interface OwnInputProps {
  fields: { name: string; label: string; hint?: string; start: string; isNumber?: boolean }[];
  /** Gives back what is wrong with each field. The picture stays as it is until everything is right. */
  onSubmit: (texts: Texts) => Record<string, string | undefined>;
  /** Something that repairs the input. */
  help?: (texts: Texts, change: (name: string, text: string) => void) => ReactNode;
}

function OwnInput({ fields, onSubmit, help }: OwnInputProps) {
  const examples = Object.fromEntries(fields.map(({ name, start }) => [name, start]));
  const [texts, setTexts] = useState<Texts>(examples);
  const [problems, setProblems] = useState<Record<string, string | undefined>>({});
  const [isShown, setIsShown] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  function change(name: string, text: string) {
    setTexts({ ...texts, [name]: text });
    setProblems({ ...problems, [name]: undefined });
    setIsShown(false);
  }

  function show(wanted: Texts) {
    const found = onSubmit(wanted);
    setProblems(found);
    const first = fields.find(({ name }) => found[name] !== undefined);
    setIsShown(!first);
    if (first) form.current?.querySelector<HTMLInputElement>(`input[name="${first.name}"]`)?.focus();
  }

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        show(texts);
      }}
      className="space-y-4"
    >
      {fields.map(({ name, label, hint, isNumber = false }) => (
        <Field
          key={name}
          name={name}
          label={label}
          hint={hint}
          value={texts[name] ?? ""}
          onChange={(event) => change(name, event.target.value)}
          error={problems[name]}
          inputMode={isNumber ? "numeric" : undefined}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
      ))}
      {help && Object.values(problems).some(Boolean) && help(texts, change)}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button type="submit">Show it</Button>
        <TextButton
          className="text-sm"
          onClick={() => {
            setTexts(examples);
            show(examples);
          }}
        >
          Use the example again
        </TextButton>
      </div>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {isShown && "The picture starts again with this input."}
      </p>
    </form>
  );
}
