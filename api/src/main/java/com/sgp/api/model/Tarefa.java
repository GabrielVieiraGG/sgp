package com.sgp.api.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "tarefa")
public class Tarefa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_tarefa")
    private Long id;

    // Relacionamento com o Projeto (Chave Estrangeira)
    @ManyToOne
    @JoinColumn(name = "id_projeto", nullable = false)
    private Projeto projeto;

    @Column(name = "nome_tarefa")
    private String nomeTarefa;

    @Column(name = "responsavel")
    private String responsavel;

    @Column(name = "data_inicio")
    private LocalDate dataInicio;

    @Column(name = "data_fim")
    private LocalDate dataFim;

    @Column(name = "status_tarefa")
    private String statusTarefa;

    // Autorrelacionamento: Uma tarefa pode depender de outra tarefa
    @ManyToOne
    @JoinColumn(name = "id_tarefa_dependente")
    private Tarefa tarefaDependente;

    public Tarefa() {}

    // --- GETTERS E SETTERS ---

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Projeto getProjeto() { return projeto; }
    public void setProjeto(Projeto projeto) { this.projeto = projeto; }

    public String getNomeTarefa() { return nomeTarefa; }
    public void setNomeTarefa(String nomeTarefa) { this.nomeTarefa = nomeTarefa; }

    public String getResponsavel() { return responsavel; }
    public void setResponsavel(String responsavel) { this.responsavel = responsavel; }

    public LocalDate getDataInicio() { return dataInicio; }
    public void setDataInicio(LocalDate dataInicio) { this.dataInicio = dataInicio; }

    public LocalDate getDataFim() { return dataFim; }
    public void setDataFim(LocalDate dataFim) { this.dataFim = dataFim; }

    public String getStatusTarefa() { return statusTarefa; }
    public void setStatusTarefa(String statusTarefa) { this.statusTarefa = statusTarefa; }

    public Tarefa getTarefaDependente() { return tarefaDependente; }
    public void setTarefaDependente(Tarefa tarefaDependente) { this.tarefaDependente = tarefaDependente; }
}