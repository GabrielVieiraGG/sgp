package com.sgp.api.controller;

import com.sgp.api.dto.TarefaRequestDTO;
import com.sgp.api.model.Projeto;
import com.sgp.api.model.Tarefa;
import com.sgp.api.repository.ProjetoRepository;
import com.sgp.api.repository.TarefaRepository;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/tarefas")
public class TarefaController {

    @Autowired
    private TarefaRepository repository;

    @Autowired
    private ProjetoRepository projetoRepository;

    @PostMapping
    public ResponseEntity<Tarefa> salvar(@Valid @RequestBody TarefaRequestDTO dto) {
        Projeto projeto = buscarProjetoValido(dto.projeto().id());
        Tarefa tarefaDependente = buscarDependenciaValida(dto.tarefaDependente(), projeto.getId(), null);

        Tarefa tarefa = new Tarefa();
        aplicarDados(tarefa, dto, projeto, tarefaDependente);

        Tarefa salva = repository.save(tarefa);
        return ResponseEntity.status(HttpStatus.CREATED).body(salva);
    }

    @GetMapping
    public ResponseEntity<List<Tarefa>> listarTodas() {
        return ResponseEntity.ok(repository.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Tarefa> buscarPorId(@PathVariable Long id) {
        return repository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Endpoint vital para o Gráfico de Gantt: Busca apenas as tarefas de um projeto específico
    @GetMapping("/projeto/{idProjeto}")
    public ResponseEntity<List<Tarefa>> buscarPorProjeto(@PathVariable Long idProjeto) {
        List<Tarefa> tarefas = repository.findByProjetoId(idProjeto);
        return ResponseEntity.ok(tarefas);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Tarefa> atualizar(@PathVariable Long id, @Valid @RequestBody TarefaRequestDTO tarefaAtualizada) {
        return repository.findById(id)
                .map(tarefa -> {
                    Projeto projeto = buscarProjetoValido(tarefaAtualizada.projeto().id());
                    Tarefa tarefaDependente = buscarDependenciaValida(
                            tarefaAtualizada.tarefaDependente(),
                            projeto.getId(),
                            id
                    );

                    aplicarDados(tarefa, tarefaAtualizada, projeto, tarefaDependente);
                    return ResponseEntity.ok(repository.save(tarefa));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        if (repository.existsById(id)) {
            repository.deleteById(id);
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }

    private Projeto buscarProjetoValido(Long projetoId) {
        return projetoRepository.findById(projetoId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Projeto informado não encontrado."
                ));
    }

    private Tarefa buscarDependenciaValida(
            TarefaRequestDTO.TarefaRef dependenciaRef,
            Long projetoId,
            Long tarefaAtualId
    ) {
        if (dependenciaRef == null) {
            return null;
        }

        if (tarefaAtualId != null && tarefaAtualId.equals(dependenciaRef.id())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Uma tarefa não pode depender dela mesma."
            );
        }

        Tarefa dependente = repository.findById(dependenciaRef.id())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Tarefa dependente informada não encontrada."
                ));

        if (dependente.getProjeto() == null || !projetoId.equals(dependente.getProjeto().getId())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A tarefa dependente deve pertencer ao mesmo projeto."
            );
        }

        // Impede ciclos de dependência (ex: Tarefa A -> Tarefa B -> Tarefa A)
        if (tarefaAtualId != null) {
            Set<Long> visitadas = new HashSet<>();
            Tarefa cursor = dependente;
            while (cursor != null) {
                if (tarefaAtualId.equals(cursor.getId())) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Dependência circular detectada entre tarefas."
                    );
                }
                if (!visitadas.add(cursor.getId())) {
                    break;
                }
                cursor = cursor.getTarefaDependente();
            }
        }

        return dependente;
    }

    private void aplicarDados(Tarefa tarefa, TarefaRequestDTO dto, Projeto projeto, Tarefa tarefaDependente) {
        tarefa.setProjeto(projeto);
        tarefa.setNomeTarefa(dto.nomeTarefa());
        tarefa.setResponsavel(dto.responsavel());
        tarefa.setDataInicio(dto.dataInicio());
        tarefa.setDataFim(dto.dataFim());
        tarefa.setStatusTarefa(dto.statusTarefa());
        tarefa.setTarefaDependente(tarefaDependente);
    }
}