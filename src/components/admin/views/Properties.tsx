import Link from "next/link";
import type { ReactNode } from "react";
import { Filter } from "@/components/admin/views/Leads";
import { Badge, button, Empty, input, link, PageHeader, primary, Table } from "@/components/admin/ui";
import { filterProperties, type Params } from "@/lib/admin/filters";
import type { Dataset } from "@/lib/admin/types";
import { formatDate, formatPrice } from "@/lib/format";
import { LOCATIONS } from "@/types/property";

interface Props {
  data: Dataset;
  base: string;
  params: Params;
  /** The demo has no editor, so names are not links and nothing can be added. */
  readOnly?: boolean;
  notice?: ReactNode;
}

export function Properties({ data, base, params, readOnly }: Props) {
  const rows = filterProperties(data.properties, params);
  return (
    <>
      <PageHeader title="Properties" description={`${rows.length} of ${data.properties.length} listings`}>
        {!readOnly && <Link href={`${base}/properties/new`} className={primary}>Add property</Link>}
      </PageHeader>
      <form className="mb-4 flex flex-wrap items-end gap-3" action={`${base}/properties`}>
        <label className="min-w-44 flex-2 text-xs font-bold text-stone uppercase">
          Search
          <input type="search" name="q" defaultValue={params.q} placeholder="Name, district or reference" className={`${input} mt-1 font-normal normal-case`} />
        </label>
        <Filter name="publication" label="Publication" value={params.publication} options={[["published", "Published"], ["draft", "Draft"], ["archived", "Archived"]]} />
        <Filter name="location" label="Location" value={params.location} options={LOCATIONS.map((l) => [l, l])} />
        <Filter name="purpose" label="Listing" value={params.purpose} options={[["sale", "For sale"], ["rent", "For rent"]]} />
        <Filter name="sort" label="Sort" value={params.sort} options={[["title", "Name"], ["price", "Price"], ["listed", "Newest"]]} />
        <button type="submit" className={button}>Apply</button>
        <Link href={`${base}/properties`} className={`${link} flex min-h-11 items-center text-sm`}>Clear</Link>
      </form>
      {rows.length === 0 ? <Empty>No listings match.</Empty> : (
        <Table label="Properties" head={["Listing", "Location", "Price", "Availability", "Publication", "Listed"]}>
          {rows.map((p) => (
            <tr key={p.id}>
              <td>
                {readOnly ? <span className="font-semibold">{p.title}</span> : <Link className={link} href={`${base}/properties/${p.id}`}>{p.title}</Link>}
                <span className="block text-stone">{p.id} · {p.type}{p.featured ? " · Featured" : ""}</span>
              </td>
              <td>{p.district}<span className="block text-stone">{p.location}</span></td>
              <td className="whitespace-nowrap">{formatPrice(p.price, p.purpose)}</td>
              <td><Badge value={p.availability} /></td>
              <td><Badge value={p.publication} /></td>
              <td className="whitespace-nowrap">{formatDate(p.listedOn)}</td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
