package app;

import org.springframework.stereotype.Service;

@Service
public class TaskServiceImpl implements TaskService {
    @Override
    public Task getTask() {
        return new Task();
    }
}
