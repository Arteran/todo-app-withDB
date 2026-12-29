import { validate as isUuid } from 'uuid';
import * as todoService from '../services/todo_service.js';

const isTitle = (title) => typeof title === 'string' && title.trim() !== '';

export const checkId = (req, res, next, id) => {
  if (!isUuid(id)) {
    res.sendStatus(404);
    return;
  }

  next();
};

export const get = async (req, res) => {
  const todos = await todoService.getAll();
  
  res.send(todos.map(todoService.normalize));
};

export const getOne = async (req, res) => {
  const { id } = req.params;

  const todo = await todoService.getById(id);
  if (!todo) {
    res.sendStatus(404);
    return
  }

  res.send(todoService.normalize(todo));
}

export const create = async (req, res) => {
  const { title } = req.body ?? {};
  if (!isTitle(title)) {
    res.sendStatus(422);

    return;
  }
  const todo = await todoService.createTodo(title.trim());

  res.statusCode = 201;

  res.send(todo);
}

export const remove = async (req, res) => {
  const { id } = req.params;
  if (!(await todoService.getById(id))) {
    res.sendStatus(404);

    return;
  }

  await todoService.remove(id);

  res.sendStatus(204);
}

export const update = async (req, res) => {
  const { id } = req.params;
  const { title, completed } = req.body ?? {};

  const todo = await todoService.getById(id);
  if (!todo) {
    res.sendStatus(404);

    return
  }

  if (!isTitle(title) || typeof completed !== 'boolean') {
    res.sendStatus(422);
    return;
  }

  await todoService.update({ id, title, completed });

  const updatedTodo = await todoService.getById(id);

  res.send(updatedTodo);
}

export const removeMany = async (req, res) => {
  const { ids } = req.body ?? {};

  if (!Array.isArray(ids) || !ids.every(isUuid)) {
    res.sendStatus(422);
    return;
  }

  await todoService.removeMany(ids);

  res.sendStatus(204);
}

export const updateMany = async (req, res) => {
  const { items } = req.body ?? {};

  const isValid = Array.isArray(items) && items.every(item => (
    isUuid(item?.id) && isTitle(item.title) && typeof item.completed === 'boolean'
  ));

  if (!isValid) {
    res.sendStatus(422);
    return;
  }

  const found = await todoService.getByIds(items.map(({ id }) => id));
  const foundIds = new Set(found.map(({ id }) => id));

  const results = items.filter(({ id }) => foundIds.has(id));
  const errors = items
    .filter(({ id }) => !foundIds.has(id))
    .map(({ id }) => ({ id, error: 'Todo not found' }));

  await todoService.updateMany(results);

  res.send({ errors, results: results.map(todoService.normalize) });
}
