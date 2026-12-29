/**
 * Where the free Gemini API may be used. From Google's list of countries (version of 22 October 2026), without the
 * European Economic Area, Switzerland and the United Kingdom, where Google allows only the paid service. The islands
 * and regions that belong to these are left out too.
 */
const geminiCountries = new Set(
  (
    "AL DZ AS AD AO AI AQ AG AR AM AW AU AZ BS BH BD BB BZ BJ BM BT BO BA BW BR IO VG BN BF BI CV KH CM CA BQ KY CF TD " +
    "CL CX CC CO KM CK CR CI CW CD DJ DM DO EC EG SV GQ ER SZ ET FK FO FJ GA GM GE GH GL GD GU GT GN GW GY HT HM HN IN " +
    "ID IQ IL JM JP JO KZ KE KI XK KW KG LA LB LS LR LY MG MW MY MV ML MH MR MU MX FM MD MC MN ME MS MA MZ NA NR NP NC " +
    "NZ NI NE NG NU NF MK MP OM PK PW PS PA PG PY PE PH PN PR QA CG RW SH KN LC VC WS SM ST SA SN RS SC SL SG SB SO ZA " +
    "GS KR SS LK SD SR TW TJ TZ TH TL TG TK TO TT TN TM TC TV TR UG UA AE US UM UY VI UZ VU VA VE VN EH YE ZM ZW"
  ).split(" "),
);

/** An unknown country counts as one where it is not allowed. */
export const mayUseGemini = (country: string | null) => country !== null && geminiCountries.has(country);
