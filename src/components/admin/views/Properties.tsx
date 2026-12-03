import { Building2, ImageOff, Plus, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Filter, FilterBar, SearchFilter } from "@/components/admin/Filters";
import { RowMenu } from "@/components/admin/RowMenu";
import { Badge, card, Empty, PageHeader, primary, shortDate, Table } from "@/components/admin/ui";
import { filterProperties, type Params } from "@/lib/admin/filters";
import type { Dataset } from "@/lib/admin/types";
import { formatPrice } from "@/lib/format";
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
        {!readOnly && <Link href={`${base}/properties/new`} className={primary}><Plus aria-hidden size={16} />Add property</Link>}
      </PageHeader>
      <FilterBar action={`${base}/properties`} clear={`${base}/properties`}>
        <SearchFilter value={params.q} placeholder="Name, district or reference" />
        <Filter name="publication" label="Publication" value={params.publication} options={[["published", "Published"], ["draft", "Draft"], ["archived", "Archived"]]} />
        <Filter name="location" label="Location" value={params.location} options={LOCATIONS.map((l) => [l, l])} />
        <Filter name="purpose" label="Listing" value={params.purpose} options={[["sale", "For sale"], ["rent", "For rent"]]} />
        <Filter name="sort" label="Sort" all="Updated" value={params.sort} options={[["title", "Name"], ["price", "Price"], ["listed", "Newest listed"]]} />
      </FilterBar>
      {rows.length === 0 ? <div className={card}><Empty icon={Building2}>No listings match.</Empty></div> : (
        <Table label="Properties" head={["Property", "Location", "Price", "Availability", "Publication", "Listed", ...(readOnly ? [] : [<span key="a" className="sr-only">Actions</span>])]}>
          {rows.map((p) => (
            <tr key={p.id}>
              <td>
                <div className="flex items-center gap-3">
                  <span className="relative flex h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-soft text-muted">
                    {p.cover ? <Image src={p.cover} alt="" fill sizes="112px" className="object-cover" /> : <ImageOff aria-label="No photograph" size={16} />}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 font-medium">
                      {readOnly ? p.title : <Link className="hover:text-primary hover:underline" href={`${base}/properties/${p.id}`}>{p.title}</Link>}
                      {p.featured && <Star aria-label="Featured" size={13} className="shrink-0 fill-current text-warning" />}
                    </span>
                    <span className="block text-[0.8125rem] whitespace-nowrap text-muted">{p.id} · {p.type} · {p.bedrooms} bed</span>
                  </span>
                </div>
              </td>
              <td>{p.district}<span className="block text-[0.8125rem] text-muted">{p.location}</span></td>
              <td className="font-medium whitespace-nowrap tabular-nums">{formatPrice(p.price, p.purpose)}</td>
              <td><Badge value={p.availability} /></td>
              <td><Badge value={p.publication} /></td>
              <td className="whitespace-nowrap text-muted tabular-nums">{shortDate(p.listedOn)}</td>
              {!readOnly && (
                <td>
                  <RowMenu label={`Actions for ${p.title}`} items={[
                    { href: `${base}/properties/${p.id}`, text: "Edit listing" },
                    { href: `${base}/properties/${p.id}/preview`, text: "Preview" },
                    ...(p.publication === "published" ? [{ href: `/properties/${p.slug}`, text: "Open public page" }] : []),
                  ]} />
                </td>
              )}
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
