package com.sgp.api.controller;

import com.sgp.api.dto.EmpresaRequestDTO;
import com.sgp.api.model.Empresa;
import com.sgp.api.repository.EmpresaRepository;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/empresas")
public class EmpresaController {

    @Autowired
    private EmpresaRepository repository;

    @GetMapping
    public ResponseEntity<List<Empresa>> listarTodas() {
        List<Empresa> lista = repository.findAll();
        return ResponseEntity.ok(lista); // Retorna 200 OK com a lista
    }

    // Busca uma empresa específica pelo ID para preencher o formulário
    @GetMapping("/{id}")
    public ResponseEntity<Empresa> buscarPorId(@PathVariable Long id) {
        return repository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Recebe os dados alterados e atualiza no banco de dados
    @PutMapping("/{id}")
    public ResponseEntity<Empresa> atualizar(@PathVariable Long id, @Valid @RequestBody EmpresaRequestDTO empresaAtualizada) {
        return repository.findById(id)
                .map(empresa -> {
                    // Atualiza apenas os campos permitidos
                    empresa.setNomeEmpresa(empresaAtualizada.nomeEmpresa());
                    empresa.setSetorAtuacao(empresaAtualizada.setorAtuacao());
                    empresa.setContatoGerencial(empresaAtualizada.contatoGerencial());
                    empresa.setContatoOperacional(empresaAtualizada.contatoOperacional());

                    Empresa salva = repository.save(empresa);
                    return ResponseEntity.ok(salva);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // Recebe o POST do fetch() do api.js
    @PostMapping
    public ResponseEntity<Empresa> cadastrar(@Valid @RequestBody EmpresaRequestDTO dto) {
        Empresa empresa = new Empresa();
        empresa.setNomeEmpresa(dto.nomeEmpresa());
        empresa.setSetorAtuacao(dto.setorAtuacao());
        empresa.setContatoGerencial(dto.contatoGerencial());
        empresa.setContatoOperacional(dto.contatoOperacional());

        Empresa empresaSalva = repository.save(empresa);

        // Retorna o status 201 (Created) e o objeto com o ID gerado pelo PostgreSQL/SQLite
        return ResponseEntity.status(HttpStatus.CREATED).body(empresaSalva);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        if (repository.existsById(id)) {
            repository.deleteById(id);
            return ResponseEntity.noContent().build(); // Status 204
        }
        return ResponseEntity.notFound().build(); // Status 404 se não achar
    }
}