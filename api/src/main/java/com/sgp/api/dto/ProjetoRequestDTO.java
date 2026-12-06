package com.sgp.api.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public record ProjetoRequestDTO(
        @NotNull(message = "A empresa vinculada é obrigatória.")
        @Valid
        EmpresaRef empresa,

        @Size(max = 150, message = "O nome do programa deve ter no máximo 150 caracteres.")
        String nomePrograma,

        @NotBlank(message = "O nome do projeto é obrigatório.")
        @Size(max = 150, message = "O nome do projeto deve ter no máximo 150 caracteres.")
        String nomeProjeto,

        @Pattern(
                regexp = "^(Planejamento|Em Andamento|Atrasado|Concluído|Cancelado)$",
                message = "Status do projeto inválido."
        )
        String statusAtual,

        @Min(value = 0, message = "O percentual de conclusão não pode ser menor que 0.")
        @Max(value = 100, message = "O percentual de conclusão não pode ser maior que 100.")
        Integer percentualConclusao,

        LocalDate dataPrevInicio,
        LocalDate dataPrevFim,
        LocalDate dataRealInicio,
        LocalDate dataRealFim,

        @DecimalMin(value = "0.00", message = "O custo do projeto não pode ser negativo.")
        BigDecimal custoProjeto,

        @DecimalMin(value = "0.00", message = "O valor da consultoria não pode ser negativo.")
        BigDecimal valorConsultoria,

        @Size(max = 100, message = "O método do projeto deve ter no máximo 100 caracteres.")
        String metodoProjeto,

        @Size(max = 2000, message = "O objetivo deve ter no máximo 2000 caracteres.")
        String objetivoProjeto,

        @Size(max = 2000, message = "Os resultados esperados devem ter no máximo 2000 caracteres.")
        String resultadosEsperados,

        @Size(max = 2000, message = "Os resultados alcançados devem ter no máximo 2000 caracteres.")
        String resultadosAlcancados,

        @Size(max = 1000, message = "A equipe alocada deve ter no máximo 1000 caracteres.")
        String equipeAlocada,

        @Size(max = 2000, message = "As observações devem ter no máximo 2000 caracteres.")
        String observacoes
) {
    public record EmpresaRef(
            @NotNull(message = "O ID da empresa é obrigatório.")
            @Positive(message = "O ID da empresa deve ser válido.")
            Long id
    ) {}

    @AssertTrue(message = "A data prevista de fim não pode ser anterior à data prevista de início.")
    public boolean isPeriodoPrevistoValido() {
        if (dataPrevInicio == null || dataPrevFim == null) {
            return true;
        }
        return !dataPrevFim.isBefore(dataPrevInicio);
    }

    @AssertTrue(message = "A data real de fim não pode ser anterior à data real de início.")
    public boolean isPeriodoRealValido() {
        if (dataRealInicio == null || dataRealFim == null) {
            return true;
        }
        return !dataRealFim.isBefore(dataRealInicio);
    }
}