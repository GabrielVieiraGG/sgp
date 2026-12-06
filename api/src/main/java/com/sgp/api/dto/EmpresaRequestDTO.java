package com.sgp.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record EmpresaRequestDTO(
        @NotBlank(message = "O nome da empresa é obrigatório.")
        @Size(max = 150, message = "O nome da empresa deve ter no máximo 150 caracteres.")
        String nomeEmpresa,

        @Size(max = 100, message = "O setor de atuação deve ter no máximo 100 caracteres.")
        String setorAtuacao,

        @Size(max = 150, message = "O contato gerencial deve ter no máximo 150 caracteres.")
        String contatoGerencial,

        @Size(max = 150, message = "O contato operacional deve ter no máximo 150 caracteres.")
        String contatoOperacional
) {}