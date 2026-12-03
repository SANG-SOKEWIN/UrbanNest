-- Sales stages: new, contacted, viewing_scheduled, negotiating, closed, lost.
-- "qualified" was never used; renaming keeps any row that might carry it.
-- New enum values cannot be used in the transaction that adds them, hence a separate file.
alter type public.lead_status rename value 'qualified' to 'negotiating';
alter type public.lead_status add value 'viewing_scheduled' before 'negotiating';
alter type public.lead_status add value 'lost' after 'closed';
