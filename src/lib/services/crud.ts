import { supabase } from "../supabase";

export { supabase };

export async function getFirst<T>(
    table: string,
    columns = "*",
    filters: Record<string, string | number | boolean | null> = {}
): Promise<T | null> {
    let query = supabase.from(table).select(columns).limit(1);

    for (const [column, value] of Object.entries(filters)) {
        query = query.eq(column, value);
    }

    const { data, error } = await query.maybeSingle();
    if (error) {
        console.error(`[crud.getFirst] Erro ao buscar em '${table}':`, error);
        throw error;
    }

    return (data as T) ?? null;
}

export async function getWhere<T>(
    table: string,
    column: string,
    value: string | number | boolean | null,
    columns = "*"
): Promise<T[]> {
    const { data, error } = await supabase
        .from(table)
        .select(columns)
        .eq(column, value);

    if (error) {
        console.error(`[crud.getWhere] Erro ao buscar em '${table}':`, error);
        throw error;
    }

    return (data as T[]) ?? [];
}

export async function getLike<T>(
    table: string,
    column: string,
    pattern: string,
    columns = "*",
    orderBy = "",
    ascending = true
): Promise<T[]> {
    let query = supabase
        .from(table)
        .select(columns)
        .like(column, pattern);

    if (orderBy) {
        query = query.order(orderBy, { ascending });
    }

    const { data, error } = await query;

    if (error) {
        console.error(`[crud.getLike] Erro ao buscar em '${table}':`, error);
        throw error;
    }

    return (data as T[]) ?? [];
}

export async function deleteWhere(
    table: string,
    column: string,
    value: string | number | boolean | null
): Promise<void> {
    const { error } = await supabase
        .from(table)
        .delete()
        .eq(column, value);

    if (error) {
        console.error(`[crud.deleteWhere] Erro ao excluir em '${table}':`, error);
        throw error;
    }
}

export async function deleteWhereIn(
    table: string,
    column: string,
    values: Array<string | number>
): Promise<void> {
    if (values.length === 0) return;

    const { error } = await supabase
        .from(table)
        .delete()
        .in(column, values);

    if (error) {
        console.error(`[crud.deleteWhereIn] Erro ao excluir em '${table}':`, error);
        throw error;
    }
}

export async function uploadFile(
    file: Blob | File,
    path: string,
    bucket = "imagens",
    upsert = true
) {
    const { data, error } = await supabase.storage
        .from(bucket)
        .upload(path, file, {
            upsert,
            contentType: file.type || "image/webp",
        });

    if (error) {
        console.error(`[crud.uploadFile] Erro ao enviar '${path}':`, error);
        throw error;
    }

    return data;
}

export function getPublicUrl(path: string, bucket = "imagens"): string {
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
}

export async function deleteFiles(
    paths: string[],
    bucket = "imagens"
): Promise<void> {
    if (paths.length === 0) return;

    const { error } = await supabase.storage.from(bucket).remove(paths);
    if (error) {
        console.error(`[crud.deleteFiles] Erro ao excluir arquivos:`, error);
        throw error;
    }
}

/**
 * Busca um único registro pelo ID em qualquer tabela.
 */
export async function getById<T>(
    table: string, 
    id: string | number, 
    columns = "*"
): Promise<T | null> {
    const { data, error } = await supabase
        .from(table)
        .select(columns)
        .eq("id", id)
        .single();

    if (error) {
        console.error(`[crud.getById] Erro ao buscar em '${table}':`, error);
        return null;
    }

    return data as T;
}

/**
 * Busca uma lista de registros de qualquer tabela.
 */
export async function getAll<T>(
    table: string, 
    columns = "*", 
    orderBy = "id", 
    ascending = true
): Promise<T[]> {
    const { data, error } = await supabase
        .from(table)
        .select(columns)
        .order(orderBy, { ascending });

    if (error) {
        console.error(`[crud.getAll] Erro ao buscar em '${table}':`, error);
        return [];
    }

    return data as T[];
}

/**
 * Atualiza um registro existente pelo ID.
 */
export async function updateById<T>(
    table: string, 
    id: string | number, 
    payload: Partial<T>
): Promise<T | null> {
    const { data, error } = await supabase
        .from(table)
        .update<Partial<T>>(payload as never)
        .eq("id", id)
        .select()
        .single();

    if (error) {
        console.error(`[crud.updateById] Erro ao atualizar '${table}':`, error);
        throw error;
    }

    return data as T;
}

/**
 * Insere um novo registro em qualquer tabela.
 */
export async function createRecord<T>(
    table: string, 
    payload: Partial<T>
): Promise<T | null> {
    const { data, error } = await supabase
        .from(table)
        .insert<Partial<T>>(payload as never)
        .select()
        .single();

    if (error) {
        console.error(`[crud.createRecord] Erro ao criar em '${table}':`, error);
        throw error;
    }

    return data as T;
}

/**
 * Remove um registro pelo ID.
 */
export async function deleteById(table: string, id: string | number): Promise<boolean> {
    const { error } = await supabase
        .from(table)
        .delete()
        .eq("id", id);

    if (error) {
        console.error(`[crud.deleteById] Erro ao deletar em '${table}':`, error);
        throw error;
    }

    return true;
}

/*
alias
*/
export const deleteRecord = deleteById; 

