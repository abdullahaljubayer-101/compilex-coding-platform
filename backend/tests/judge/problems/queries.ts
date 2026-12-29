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

const withoutOrders = `select id, name
from customers c
where not exists (select 1 from orders o where o.customer_id = c.id and o.status <> 'cancelled')
order by name, id`;

const withoutOrdersByJoin = `select customers.id, customers.name
from customers
left join orders on orders.customer_id = customers.id and orders.status <> 'cancelled'
where orders.id is null
order by customers.name, customers.id`;

export const customersWithoutOrdersAnswers: Answers = {
  right: [answer(withoutOrders), answer(withoutOrdersByJoin)],
  wrong: [
    { mistake: "counts cancelled orders", ...answer(withoutOrders.replace(" and o.status <> 'cancelled'", "")) },
    { mistake: "forgets that guests have no id", ...answer("select id, name from customers where id not in (select customer_id from orders where status <> 'cancelled') order by name, id") },
    { mistake: "puts the condition about the status into where", ...answer(withoutOrdersByJoin.replace(" and orders.status <> 'cancelled'", "").replace("where orders.id is null", "where orders.id is null or orders.status = 'cancelled'")) },
    { mistake: "counts only paid orders", ...answer(withoutOrders.replace("o.status <> 'cancelled'", "o.status = 'paid'")) },
    { mistake: "forgets the order of the ids", ...answer(withoutOrders.replace("order by name, id", "order by name, id desc")) },
    { mistake: "knows only the examples", ...answer(`select column1, column2 from (
  select column1, column2, 4 as size from (values (2, 'Asha'), (4, 'Bilal'), (3, 'Chitra'))
  union all select column1, column2, 3 from (values (3, 'Esha'), (7, 'Esha'))
) where size = (select count(*) from customers) order by column2, column1`) },
  ],
};

const byMonth = `with months as (
  select substr(day, 1, 7) as month, sum(amount) as total from sales group by 1
)
select month, total, total - lag(total) over (order by month) as change
from months
order by month`;

export const monthlySalesAnswers: Answers = {
  right: [
    answer(byMonth),
    answer(`select strftime('%Y-%m', day) as month, sum(amount), sum(amount) - lag(sum(amount)) over (order by strftime('%Y-%m', day))
from sales group by month order by month;`),
  ],
  wrong: [
    { mistake: "puts the same month of all years together", ...answer(byMonth.replace("substr(day, 1, 7)", "substr(day, 6, 2)")) },
    { mistake: "writes 0 for the first month", ...answer(byMonth.replace("lag(total)", "lag(total, 1, total)")) },
    { mistake: "subtracts in the wrong direction", ...answer(byMonth.replace("total - lag(total) over (order by month)", "lag(total) over (order by month) - total")) },
    { mistake: "leaves out what was given back", ...answer(byMonth.replace("from sales group", "from sales where amount > 0 group")) },
    { mistake: "compares only with the month directly before", ...answer(`with months as (select substr(day, 1, 7) as month, sum(amount) as total from sales group by 1)
select a.month, a.total, a.total - b.total from months a
left join months b on b.month = strftime('%Y-%m', a.month || '-01', '-1 month') order by a.month`) },
    { mistake: "knows only the examples", ...answer(`select column1, column2, column3 from (
  select *, 4 as size from (values ('2026-01', 50, null), ('2026-02', 70, 20))
  union all select *, 3 from (values ('2025-12', 90, null), ('2026-03', 45, -45))
) where size = (select count(*) from sales) order by column1`) },
  ],
};

const second = `with ranked as (
  select team_id, salary, dense_rank() over (partition by team_id order by salary desc) as place from employees
)
select teams.name, max(ranked.salary)
from teams
left join ranked on ranked.team_id = teams.id and ranked.place = 2
group by teams.id
order by teams.name`;

export const secondHighestSalaryAnswers: Answers = {
  right: [
    answer(second),
    answer(`select name, (select max(salary) from employees e where e.team_id = t.id and e.salary < (select max(salary) from employees where team_id = t.id))
from teams t order by name;`),
  ],
  wrong: [
    { mistake: "counts equal salaries twice", ...answer(second.replace("dense_rank()", "row_number()")) },
    { mistake: "skips a place after equal salaries", ...answer(second.replace("dense_rank()", "rank()")) },
    { mistake: "loses the teams without a second salary", ...answer(second.replace("left join", "join")) },
    { mistake: "takes the lowest one", ...answer(second.replace("order by salary desc", "order by salary")) },
    { mistake: "compares with the top of the whole company", ...answer("select t.name, max(e.salary) from teams t left join employees e on e.team_id = t.id and e.salary < (select max(salary) from employees) group by t.id order by t.name") },
    { mistake: "knows only the examples", ...answer(`select column1, column2 from (
  select *, 3 as size from (values ('Data', 80), ('Office', null), ('Web', 70))
  union all select *, 2 from (values ('Garage', null), ('Lab', null))
) where size = (select count(*) from teams) order by column1`) },
  ],
};
