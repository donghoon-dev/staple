-- Staple 0.7.2: footwear and accessories do not have apparel fit or fabric weight.
-- Existing CHECK constraints continue to enforce valid enum values whenever non-null.

alter table public.garments
  alter column weight_level drop not null,
  alter column fit drop not null;
