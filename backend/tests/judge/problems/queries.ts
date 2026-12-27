import type { Answer } from "../../../src/services/judge/judge.ts";
import type { Answers } from "./answers.ts";

const answer = (code: string): Answer => ({ language: "sql", code });

const byDepartment = `select d.name, count(e.id) as people
from departments d
left join employees e on e.department_id = d.id
group by d.id
order by people desc, d.name`;

export const employeesByDepartmentAnswers: Answers = {
  right: [
    answer(byDepartment),
    answer("select name, (select count(*) from employees where department_id = departments.id) as people from departments order by 2 desc, 1;"),
  ],
  wrong: [
    { mistake: "loses the empty departments", ...answer(byDepartment.replace("left join", "join")) },
    { mistake: "counts one person in an empty department", ...answer(byDepartment.replace("count(e.id)", "count(*)")) },
    { mistake: "forgets the order of the names", ...answer(byDepartment.replace(", d.name", ", d.name desc")) },
    { mistake: "counts people without a department", ...answer(byDepartment.replace("left join employees e on e.department_id = d.id", "full join employees e on e.department_id = d.id")) },
    // The tests of a query are tables, so knowing the examples means knowing their numbers of rows.
    { mistake: "knows only the examples", ...answer(`select column1, column2 from (
  select column1, column2, 3 as size from (values ('Sales', 2), ('Support', 1), ('Design', 0))
  union all select column1, column2, 2 from (values ('Bar', 1), ('Kitchen', 1))
) where size = (select count(*) from departments) order by column2 desc, column1`) },
  ],
};

const report = `with numbered as (
  select product_id, units, day, row_number() over (partition by product_id order by day desc, id desc) as number from sales
), totals as (
  select product_id, sum(units) as total, max(day) as last_day, max(case when number = 1 then units end) as last_units
  from numbered group by product_id
)
select name, total, last_day, last_units
from totals join products on products.id = totals.product_id
order by total desc, name`;

export const sqlOptimizationAnswers: Answers = {
  right: [
    answer(report),
    answer(`select p.name, s.total, s.day, s.units
from (
  select *, sum(units) over (partition by product_id) as total, rank() over (partition by product_id order by day desc, id desc) as place from sales
) s
join products p on p.id = s.product_id
where s.place = 1
order by 2 desc, 1`),
  ],
  wrong: [
    { mistake: "takes the sale with the highest id, not of the last day", ...answer(report.replace("order by day desc, id desc", "order by id desc")) },
    { mistake: "takes the biggest sale", ...answer(report.replace("max(case when number = 1 then units end)", "max(units)")) },
    { mistake: "forgets the id when a product was sold twice on a day", ...answer(report.replace("day desc, id desc", "day desc, id")) },
    { mistake: "shows products that nobody bought", ...answer(report.replace("from totals join products", "from products left join totals")) },
    { mistake: "knows only the examples", ...answer(`select column1, column2, column3, column4 from (
  select *, 3 as size from (values ('Chair', 10, '2026-03-02', 1), ('Lamp', 6, '2026-03-09', 2))
  union all select *, 2 from (values ('Bowl', 5, '2026-04-30', 5), ('Mug', 5, '2026-05-05', 2))
) where size = (select count(*) from products) order by column2 desc, column1`) },
  ],
  slow: [
    // The three small queries of the old program, for each product.
    answer(`select name,
  (select sum(units) from sales where product_id = products.id) as total,
  (select max(day) from sales where product_id = products.id) as last_day,
  (select units from sales where product_id = products.id order by day desc, id desc limit 1) as last_units
from products
where exists (select 1 from sales where product_id = products.id)
order by total desc, name`),
  ],
};
