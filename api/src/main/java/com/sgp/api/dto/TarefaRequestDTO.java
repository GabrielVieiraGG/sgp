package com.sgp.api.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record TarefaRequestDTO(
        @NotNull(message = "O projeto vinculado é obrigatório.")
        @Valid
        ProjetoRef projeto,

        @NotBlank(message = "O nome da tarefa é obrigatório.")
        @Size(max = 150, message = "O nome da tarefa deve ter no máximo 150 caracteres.")
        String nomeTarefa,

        @Size(max = 150, message = "O nome do responsável deve ter no máximo 150 caracteres.")
        String responsavel,

        LocalDate dataInicio,
        LocalDate dataFim,

        @Pattern(
                regexp = "^(A Fazer|Em Andamento|Concluída|Bloqueada)$",
                message = "Status da tarefa inválido."
        )
        String statusTarefa,

        @Valid
        TarefaRef tarefaDependente
) {
    public record ProjetoRef(
            @NotNull(message = "O ID do projeto é obrigatório.")
            @Positive(message = "O ID do projeto deve ser válido.")
            Long id
    ) {}

    public record TarefaRef(
            @NotNull(message = "O ID da tarefa dependente é obrigatório.")
            @Positive(message = "O ID da tarefa dependente deve ser válido.")
            Long id
    ) {}

    @AssertTrue(message = "A data de fim não pode ser anterior à data de início.")
    public boolean isPeriodoValido() {
        if (dataInicio == null || dataFim == null) {
            return true;
        }
        return !dataFim.isBefore(dataInicio);
    }
}