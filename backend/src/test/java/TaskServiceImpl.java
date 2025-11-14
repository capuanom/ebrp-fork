package app;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class TaskServiceImplTest {
    @Test
    void testGetTask() {
        assertNotNull(new TaskServiceImpl().getTask());
    }
}
